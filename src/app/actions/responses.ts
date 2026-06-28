"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, isNotNull, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  responses,
  answers,
  surveys,
  questions,
  themes,
  responseThemes,
} from "@/db/schema";
import { newId } from "@/lib/ids";
import { requireCapability } from "@/lib/auth";
import { analyzeComment, type AnalysisResult } from "@/lib/ai";
import { listThemes } from "@/lib/queries";

/* ------------------------------------------------------------------ */
/* Public: submit a response                                           */
/* ------------------------------------------------------------------ */
const segmentSchema = z.object({
  plan: z.string().optional(),
  region: z.string().optional(),
  channel: z.string().optional(),
});

export type SubmitState = { error?: string };

export async function submitResponse(
  _prev: SubmitState,
  formData: FormData,
): Promise<SubmitState> {
  const surveyId = String(formData.get("surveyId") ?? "");
  const survey = db
    .select()
    .from(surveys)
    .where(and(eq(surveys.id, surveyId), eq(surveys.status, "live")))
    .get();
  if (!survey) return { error: "This survey is not available." };

  const npsRaw = formData.get("nps");
  const csatRaw = formData.get("csat");
  const comment = String(formData.get("comment") ?? "").trim() || null;

  let npsScore: number | null = null;
  let csatScore: number | null = null;

  if (survey.type === "nps" || npsRaw != null) {
    const n = Number(npsRaw);
    if (npsRaw != null && npsRaw !== "" && (!Number.isInteger(n) || n < 0 || n > 10))
      return { error: "Please provide a score between 0 and 10." };
    if (npsRaw != null && npsRaw !== "") npsScore = n;
  }
  if (survey.type === "csat" || csatRaw != null) {
    const n = Number(csatRaw);
    if (csatRaw != null && csatRaw !== "" && (!Number.isInteger(n) || n < 1 || n > 5))
      return { error: "Please provide a rating between 1 and 5." };
    if (csatRaw != null && csatRaw !== "") csatScore = n;
  }

  if (survey.type === "nps" && npsScore == null)
    return { error: "Please select a score." };
  if (survey.type === "csat" && csatScore == null)
    return { error: "Please select a rating." };

  const parsedSegment = segmentSchema.safeParse({
    plan: formData.get("plan") || undefined,
    region: formData.get("region") || undefined,
    channel: formData.get("channel") || undefined,
  });
  const segment = parsedSegment.success ? parsedSegment.data : {};

  const responseId = newId("resp");
  db.insert(responses)
    .values({
      id: responseId,
      orgId: survey.orgId,
      surveyId,
      npsScore,
      csatScore,
      comment,
      segmentJson: { ...segment, channel: segment.channel ?? "web" },
      analysisSource: "none",
    })
    .run();

  // Map submitted values to the survey's actual questions.
  const qs = db
    .select()
    .from(questions)
    .where(eq(questions.surveyId, surveyId))
    .all();
  const scoreQ = qs.find((q) => q.type === "nps" || q.type === "csat");
  const textQ = qs.find((q) => q.type === "text");
  const score = npsScore ?? csatScore;

  if (scoreQ && score != null) {
    db.insert(answers)
      .values({
        id: newId("ans"),
        responseId,
        questionId: scoreQ.id,
        valueNumber: score,
      })
      .run();
  }
  if (textQ && comment) {
    db.insert(answers)
      .values({
        id: newId("ans"),
        responseId,
        questionId: textQ.id,
        valueText: comment,
      })
      .run();
  }

  redirect(`/s/${surveyId}/thanks`);
}

/* ------------------------------------------------------------------ */
/* Internal: apply an analysis result to a response                    */
/* ------------------------------------------------------------------ */
function applyAnalysis(
  orgId: string,
  responseId: string,
  result: AnalysisResult,
) {
  db.update(responses)
    .set({
      sentiment: result.sentiment,
      summary: result.summary,
      analysisSource: result.source,
    })
    .where(eq(responses.id, responseId))
    .run();

  // Map theme names to ids, creating new themes for unmatched names.
  const existing = listThemes(orgId);
  const byLower = new Map(existing.map((t) => [t.name.toLowerCase(), t]));
  for (const name of result.themes) {
    const clean = name.trim();
    if (!clean) continue;
    let theme = byLower.get(clean.toLowerCase());
    if (!theme) {
      const id = newId("thm");
      db.insert(themes)
        .values({ id, orgId, name: clean, color: "#6366f1" })
        .run();
      theme = { id, orgId, name: clean, color: "#6366f1", keywords: null, createdAt: new Date() };
      byLower.set(clean.toLowerCase(), theme);
    }
    db.insert(responseThemes)
      .values({
        responseId,
        themeId: theme.id,
        source: "ai",
        confidence: result.confidence,
      })
      .onConflictDoNothing()
      .run();
  }
}

export async function analyzeResponse(responseId: string) {
  const user = await requireCapability("run_analysis");
  const row = db
    .select()
    .from(responses)
    .where(and(eq(responses.id, responseId), eq(responses.orgId, user.orgId)))
    .get();
  if (!row || !row.comment) return { ok: false, error: "Nothing to analyze." };

  const themeRefs = listThemes(user.orgId).map((t) => ({
    id: t.id,
    name: t.name,
    keywords: t.keywords,
  }));
  const result = await analyzeComment(row.comment, themeRefs);
  applyAnalysis(user.orgId, responseId, result);

  revalidatePath(`/responses/${responseId}`);
  revalidatePath("/responses");
  revalidatePath("/");
  return { ok: true, source: result.source };
}

export async function analyzeBatch(limit = 25) {
  const user = await requireCapability("run_analysis");
  const rows = db
    .select()
    .from(responses)
    .where(
      and(
        eq(responses.orgId, user.orgId),
        eq(responses.analysisSource, "none"),
        isNotNull(responses.comment),
        sql`${responses.comment} <> ''`,
      ),
    )
    .limit(limit)
    .all();

  const themeRefs = listThemes(user.orgId).map((t) => ({
    id: t.id,
    name: t.name,
    keywords: t.keywords,
  }));

  let processed = 0;
  let llm = 0;
  for (const row of rows) {
    if (!row.comment) continue;
    const result = await analyzeComment(row.comment, themeRefs);
    applyAnalysis(user.orgId, row.id, result);
    processed++;
    if (result.source === "llm") llm++;
  }

  revalidatePath("/responses");
  revalidatePath("/themes");
  revalidatePath("/");
  return { ok: true, processed, llm };
}

/* ------------------------------------------------------------------ */
/* Manual theme tagging                                                */
/* ------------------------------------------------------------------ */
export async function assignTheme(responseId: string, themeId: string) {
  const user = await requireCapability("manage_themes");
  const ok = db
    .select({ id: responses.id })
    .from(responses)
    .where(and(eq(responses.id, responseId), eq(responses.orgId, user.orgId)))
    .get();
  if (!ok) return { ok: false };
  db.insert(responseThemes)
    .values({ responseId, themeId, source: "manual" })
    .onConflictDoNothing()
    .run();
  revalidatePath(`/responses/${responseId}`);
  return { ok: true };
}

export async function removeTheme(responseId: string, themeId: string) {
  const user = await requireCapability("manage_themes");
  const ok = db
    .select({ id: responses.id })
    .from(responses)
    .where(and(eq(responses.id, responseId), eq(responses.orgId, user.orgId)))
    .get();
  if (!ok) return { ok: false };
  db.delete(responseThemes)
    .where(
      and(
        eq(responseThemes.responseId, responseId),
        eq(responseThemes.themeId, themeId),
      ),
    )
    .run();
  revalidatePath(`/responses/${responseId}`);
  return { ok: true };
}

export async function setSentiment(
  responseId: string,
  sentiment: "positive" | "neutral" | "negative",
) {
  const user = await requireCapability("manage_themes");
  db.update(responses)
    .set({ sentiment, analysisSource: "rules" })
    .where(and(eq(responses.id, responseId), eq(responses.orgId, user.orgId)))
    .run();
  revalidatePath(`/responses/${responseId}`);
  return { ok: true };
}
