import "server-only";
import { and, desc, eq, gte, inArray, like, lte, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import {
  responses,
  surveys,
  themes,
  responseThemes,
  questions,
  answers,
  users,
  type Sentiment,
  type Theme,
} from "@/db/schema";

export type ResponseFilters = {
  surveyId?: string;
  sentiment?: Sentiment;
  themeId?: string;
  plan?: string;
  region?: string;
  channel?: string;
  search?: string;
  from?: Date;
  to?: Date;
  analyzed?: "analyzed" | "unanalyzed";
};

function buildConditions(orgId: string, f: ResponseFilters): SQL[] {
  const conds: SQL[] = [eq(responses.orgId, orgId)];
  if (f.surveyId) conds.push(eq(responses.surveyId, f.surveyId));
  if (f.sentiment) conds.push(eq(responses.sentiment, f.sentiment));
  if (f.plan)
    conds.push(sql`json_extract(${responses.segmentJson}, '$.plan') = ${f.plan}`);
  if (f.region)
    conds.push(
      sql`json_extract(${responses.segmentJson}, '$.region') = ${f.region}`,
    );
  if (f.channel)
    conds.push(
      sql`json_extract(${responses.segmentJson}, '$.channel') = ${f.channel}`,
    );
  if (f.search) conds.push(like(responses.comment, `%${f.search}%`));
  if (f.from) conds.push(gte(responses.submittedAt, f.from));
  if (f.to) conds.push(lte(responses.submittedAt, f.to));
  if (f.analyzed === "analyzed")
    conds.push(sql`${responses.analysisSource} <> 'none'`);
  if (f.analyzed === "unanalyzed")
    conds.push(eq(responses.analysisSource, "none"));
  if (f.themeId) {
    const sub = db
      .select({ id: responseThemes.responseId })
      .from(responseThemes)
      .where(eq(responseThemes.themeId, f.themeId));
    conds.push(inArray(responses.id, sub));
  }
  return conds;
}

/** Minimal rows for metric computation. */
export function metricRows(orgId: string, f: ResponseFilters = {}) {
  return db
    .select({
      submittedAt: responses.submittedAt,
      npsScore: responses.npsScore,
      csatScore: responses.csatScore,
      sentiment: responses.sentiment,
    })
    .from(responses)
    .where(and(...buildConditions(orgId, f)))
    .all();
}

export type ResponseListItem = {
  id: string;
  surveyName: string;
  surveyType: string;
  submittedAt: Date;
  npsScore: number | null;
  csatScore: number | null;
  comment: string | null;
  sentiment: Sentiment | null;
  analysisSource: string;
  segment: { plan?: string; region?: string; channel?: string } | null;
  themes: { id: string; name: string; color: string }[];
};

export function listResponses(
  orgId: string,
  f: ResponseFilters = {},
  opts: { limit?: number; offset?: number } = {},
): { items: ResponseListItem[]; total: number } {
  const conds = buildConditions(orgId, f);
  const limit = opts.limit ?? 25;
  const offset = opts.offset ?? 0;

  const totalRow = db
    .select({ c: sql<number>`count(*)` })
    .from(responses)
    .where(and(...conds))
    .get();

  const rows = db
    .select({
      id: responses.id,
      surveyName: surveys.name,
      surveyType: surveys.type,
      submittedAt: responses.submittedAt,
      npsScore: responses.npsScore,
      csatScore: responses.csatScore,
      comment: responses.comment,
      sentiment: responses.sentiment,
      analysisSource: responses.analysisSource,
      segmentJson: responses.segmentJson,
    })
    .from(responses)
    .innerJoin(surveys, eq(responses.surveyId, surveys.id))
    .where(and(...conds))
    .orderBy(desc(responses.submittedAt))
    .limit(limit)
    .offset(offset)
    .all();

  const ids = rows.map((r) => r.id);
  const themeLinks = ids.length
    ? db
        .select({
          responseId: responseThemes.responseId,
          id: themes.id,
          name: themes.name,
          color: themes.color,
        })
        .from(responseThemes)
        .innerJoin(themes, eq(responseThemes.themeId, themes.id))
        .where(inArray(responseThemes.responseId, ids))
        .all()
    : [];
  const byResponse = new Map<string, ResponseListItem["themes"]>();
  for (const l of themeLinks) {
    const arr = byResponse.get(l.responseId) ?? [];
    arr.push({ id: l.id, name: l.name, color: l.color });
    byResponse.set(l.responseId, arr);
  }

  const items: ResponseListItem[] = rows.map((r) => ({
    id: r.id,
    surveyName: r.surveyName,
    surveyType: r.surveyType,
    submittedAt: r.submittedAt,
    npsScore: r.npsScore,
    csatScore: r.csatScore,
    comment: r.comment,
    sentiment: r.sentiment,
    analysisSource: r.analysisSource,
    segment: r.segmentJson ?? null,
    themes: byResponse.get(r.id) ?? [],
  }));

  return { items, total: totalRow?.c ?? 0 };
}

export function getResponseDetail(orgId: string, id: string) {
  const row = db
    .select({
      response: responses,
      surveyName: surveys.name,
      surveyType: surveys.type,
    })
    .from(responses)
    .innerJoin(surveys, eq(responses.surveyId, surveys.id))
    .where(and(eq(responses.orgId, orgId), eq(responses.id, id)))
    .get();
  if (!row) return null;

  const ans = db
    .select({
      prompt: questions.prompt,
      type: questions.type,
      order: questions.order,
      valueText: answers.valueText,
      valueNumber: answers.valueNumber,
    })
    .from(answers)
    .innerJoin(questions, eq(answers.questionId, questions.id))
    .where(eq(answers.responseId, id))
    .orderBy(questions.order)
    .all();

  const assignedThemes = db
    .select({
      id: themes.id,
      name: themes.name,
      color: themes.color,
      source: responseThemes.source,
      confidence: responseThemes.confidence,
    })
    .from(responseThemes)
    .innerJoin(themes, eq(responseThemes.themeId, themes.id))
    .where(eq(responseThemes.responseId, id))
    .all();

  return {
    ...row.response,
    surveyName: row.surveyName,
    surveyType: row.surveyType,
    answers: ans,
    themes: assignedThemes,
  };
}

/* ------------------------------------------------------------------ */
/* Surveys                                                             */
/* ------------------------------------------------------------------ */
export function listSurveys(orgId: string) {
  const rows = db
    .select({
      id: surveys.id,
      name: surveys.name,
      description: surveys.description,
      type: surveys.type,
      status: surveys.status,
      createdAt: surveys.createdAt,
      responseCount: sql<number>`count(${responses.id})`,
    })
    .from(surveys)
    .leftJoin(responses, eq(responses.surveyId, surveys.id))
    .where(eq(surveys.orgId, orgId))
    .groupBy(surveys.id)
    .orderBy(desc(surveys.createdAt))
    .all();
  return rows;
}

export function getSurvey(orgId: string, id: string) {
  const survey = db
    .select()
    .from(surveys)
    .where(and(eq(surveys.orgId, orgId), eq(surveys.id, id)))
    .get();
  if (!survey) return null;
  const qs = db
    .select()
    .from(questions)
    .where(eq(questions.surveyId, id))
    .orderBy(questions.order)
    .all();
  return { ...survey, questions: qs };
}

/** Public lookup — only returns surveys that are live. */
export function getLiveSurvey(id: string) {
  const survey = db
    .select()
    .from(surveys)
    .where(and(eq(surveys.id, id), eq(surveys.status, "live")))
    .get();
  if (!survey) return null;
  const qs = db
    .select()
    .from(questions)
    .where(eq(questions.surveyId, id))
    .orderBy(questions.order)
    .all();
  return { ...survey, questions: qs };
}

/* ------------------------------------------------------------------ */
/* Themes                                                             */
/* ------------------------------------------------------------------ */
export type ThemeWithStats = Theme & {
  total: number;
  positive: number;
  neutral: number;
  negative: number;
};

export function listThemesWithStats(orgId: string): ThemeWithStats[] {
  const base = db
    .select()
    .from(themes)
    .where(eq(themes.orgId, orgId))
    .orderBy(themes.name)
    .all();

  const stats = db
    .select({
      themeId: responseThemes.themeId,
      sentiment: responses.sentiment,
      c: sql<number>`count(*)`,
    })
    .from(responseThemes)
    .innerJoin(responses, eq(responseThemes.responseId, responses.id))
    .where(eq(responses.orgId, orgId))
    .groupBy(responseThemes.themeId, responses.sentiment)
    .all();

  const map = new Map<string, { total: number; positive: number; neutral: number; negative: number }>();
  for (const s of stats) {
    const cur = map.get(s.themeId) ?? {
      total: 0,
      positive: 0,
      neutral: 0,
      negative: 0,
    };
    cur.total += s.c;
    if (s.sentiment) cur[s.sentiment] += s.c;
    map.set(s.themeId, cur);
  }

  return base.map((t) => ({
    ...t,
    total: map.get(t.id)?.total ?? 0,
    positive: map.get(t.id)?.positive ?? 0,
    neutral: map.get(t.id)?.neutral ?? 0,
    negative: map.get(t.id)?.negative ?? 0,
  }));
}

export function listThemes(orgId: string): Theme[] {
  return db
    .select()
    .from(themes)
    .where(eq(themes.orgId, orgId))
    .orderBy(themes.name)
    .all();
}

/* ------------------------------------------------------------------ */
/* Segment option discovery (for filter dropdowns)                     */
/* ------------------------------------------------------------------ */
export function segmentOptions(orgId: string) {
  const read = (key: string) =>
    db
      .select({
        v: sql<string>`json_extract(${responses.segmentJson}, ${"$." + key})`,
      })
      .from(responses)
      .where(eq(responses.orgId, orgId))
      .groupBy(sql`1`)
      .all()
      .map((r) => r.v)
      .filter((v): v is string => !!v)
      .sort();
  return {
    plans: read("plan"),
    regions: read("region"),
    channels: read("channel"),
  };
}

export function unanalyzedCount(orgId: string): number {
  const row = db
    .select({ c: sql<number>`count(*)` })
    .from(responses)
    .where(
      and(
        eq(responses.orgId, orgId),
        eq(responses.analysisSource, "none"),
        sql`${responses.comment} is not null and ${responses.comment} <> ''`,
      ),
    )
    .get();
  return row?.c ?? 0;
}

export function themeBreakdown(orgId: string, f: ResponseFilters = {}) {
  const conds = buildConditions(orgId, f);
  return db
    .select({
      id: themes.id,
      name: themes.name,
      color: themes.color,
      count: sql<number>`count(${responseThemes.responseId})`,
    })
    .from(responseThemes)
    .innerJoin(responses, eq(responseThemes.responseId, responses.id))
    .innerJoin(themes, eq(responseThemes.themeId, themes.id))
    .where(and(...conds))
    .groupBy(themes.id)
    .orderBy(desc(sql`count(${responseThemes.responseId})`))
    .all();
}

export function recentComments(orgId: string, f: ResponseFilters = {}, limit = 6) {
  const conds = buildConditions(orgId, {
    ...f,
    search: f.search,
  });
  conds.push(sql`${responses.comment} is not null and ${responses.comment} <> ''`);
  return db
    .select({
      id: responses.id,
      comment: responses.comment,
      sentiment: responses.sentiment,
      submittedAt: responses.submittedAt,
      npsScore: responses.npsScore,
      csatScore: responses.csatScore,
      surveyType: surveys.type,
    })
    .from(responses)
    .innerJoin(surveys, eq(responses.surveyId, surveys.id))
    .where(and(...conds))
    .orderBy(desc(responses.submittedAt))
    .limit(limit)
    .all();
}

export function listUsers(orgId: string) {
  return db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(eq(users.orgId, orgId))
    .orderBy(users.name)
    .all();
}
