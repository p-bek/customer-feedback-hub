/**
 * Seed script: creates one organization, three users (admin/analyst/viewer),
 * a theme taxonomy, an NPS + a CSAT survey, and ~200 realistic responses with
 * free-text comments. Run with: `npm run db:seed`.
 */
import { db, ensureMigrated } from "./index";
import {
  organizations,
  users,
  surveys,
  questions,
  responses,
  answers,
  themes,
  responseThemes,
  type Sentiment,
} from "./schema";
import { newId } from "../lib/ids";
import { hashPassword } from "../lib/password";
import { ruleAnalyze, type ThemeRef } from "../lib/ai-rules";

/* ---- deterministic RNG (mulberry32) ---- */
function rng(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = rng(42);
const pick = <T>(arr: T[]): T => arr[Math.floor(rand() * arr.length)];
const chance = (p: number) => rand() < p;
const randInt = (min: number, max: number) =>
  Math.floor(rand() * (max - min + 1)) + min;

const THEME_DEFS = [
  { name: "Pricing", color: "#f59e0b" },
  { name: "Onboarding", color: "#06b6d4" },
  { name: "Performance", color: "#8b5cf6" },
  { name: "Reliability", color: "#ef4444" },
  { name: "UI/UX", color: "#ec4899" },
  { name: "Support", color: "#10b981" },
  { name: "Features", color: "#3b82f6" },
  { name: "Documentation", color: "#6366f1" },
];

type CommentDef = { text: string; sentiment: Sentiment };

const COMMENTS: CommentDef[] = [
  // positive
  { text: "The onboarding was super smooth and the team had us set up in a day.", sentiment: "positive" },
  { text: "Performance is fast and the dashboards load instantly.", sentiment: "positive" },
  { text: "Support is incredibly responsive — they solved my ticket in minutes.", sentiment: "positive" },
  { text: "Love the clean UI, it's intuitive and easy to navigate.", sentiment: "positive" },
  { text: "Rock solid reliability, we haven't had a single outage all quarter.", sentiment: "positive" },
  { text: "Great value for the price, the Pro plan pays for itself.", sentiment: "positive" },
  { text: "The new API integration features are exactly what we needed.", sentiment: "positive" },
  { text: "Documentation is thorough with genuinely helpful examples.", sentiment: "positive" },
  { text: "Best feedback tool we've used — the team loves the reporting.", sentiment: "positive" },
  { text: "Setup was easy and the product is reliable and fast.", sentiment: "positive" },
  // negative
  { text: "Pricing is too expensive for what you get, the Enterprise plan is overpriced.", sentiment: "negative" },
  { text: "The app is slow and laggy, reports take forever to load.", sentiment: "negative" },
  { text: "We hit a crash almost every week, reliability needs serious work.", sentiment: "negative" },
  { text: "Onboarding was confusing and the setup took us days.", sentiment: "negative" },
  { text: "Support was slow to respond and didn't really solve my issue.", sentiment: "negative" },
  { text: "The interface is cluttered and confusing to use.", sentiment: "negative" },
  { text: "Missing key features like SSO and a proper export option.", sentiment: "negative" },
  { text: "Documentation is lacking and the examples are outdated.", sentiment: "negative" },
  { text: "Too many bugs lately, it's frustrating and unreliable.", sentiment: "negative" },
  { text: "The pricing jumped and now it's just too expensive for a small team.", sentiment: "negative" },
  // neutral
  { text: "It does the job. Nothing special but works for our team.", sentiment: "neutral" },
  { text: "Decent product overall, a few rough edges here and there.", sentiment: "neutral" },
  { text: "Works as expected. Would like to see more integrations.", sentiment: "neutral" },
  { text: "Average experience, the basics are covered.", sentiment: "neutral" },
  { text: "Fine for now, evaluating a couple of alternatives too.", sentiment: "neutral" },
];

const PLANS = ["Free", "Pro", "Enterprise"];
const REGIONS = ["NA", "EU", "APAC"];
const CHANNELS = ["web", "email", "in-app"];

function npsFor(s: Sentiment): number {
  if (s === "positive") return chance(0.6) ? 10 : 9;
  if (s === "neutral") return chance(0.5) ? 7 : 8;
  return randInt(0, 6);
}
function csatFor(s: Sentiment): number {
  if (s === "positive") return chance(0.7) ? 5 : 4;
  if (s === "neutral") return 3;
  return chance(0.5) ? 1 : 2;
}

async function main() {
  ensureMigrated();

  console.log("Clearing existing data…");
  db.delete(responseThemes).run();
  db.delete(answers).run();
  db.delete(responses).run();
  db.delete(questions).run();
  db.delete(surveys).run();
  db.delete(themes).run();
  db.delete(users).run();
  db.delete(organizations).run();

  /* ---- org ---- */
  const orgId = newId("org");
  db.insert(organizations).values({ id: orgId, name: "Acme SaaS" }).run();

  /* ---- users ---- */
  const pwd = hashPassword("password123");
  const userDefs = [
    { name: "Avery Admin", email: "admin@acme.test", role: "admin" as const },
    { name: "Ana Analyst", email: "analyst@acme.test", role: "analyst" as const },
    { name: "Vic Viewer", email: "viewer@acme.test", role: "viewer" as const },
  ];
  for (const u of userDefs) {
    db.insert(users)
      .values({
        id: newId("usr"),
        orgId,
        name: u.name,
        email: u.email,
        passwordHash: pwd,
        role: u.role,
      })
      .run();
  }

  /* ---- themes ---- */
  const themeRows: ThemeRef[] = [];
  for (const t of THEME_DEFS) {
    const id = newId("thm");
    db.insert(themes).values({ id, orgId, name: t.name, color: t.color }).run();
    themeRows.push({ id, name: t.name });
  }
  const themeIdByName = new Map(themeRows.map((t) => [t.name, t.id]));

  /* ---- surveys + questions ---- */
  const npsSurveyId = newId("sv");
  db.insert(surveys)
    .values({
      id: npsSurveyId,
      orgId,
      name: "Product NPS — Q2",
      description: "Quarterly relationship NPS across all active customers.",
      type: "nps",
      status: "live",
    })
    .run();
  const npsQ = newId("q");
  const npsTextQ = newId("q");
  db.insert(questions)
    .values([
      {
        id: npsQ,
        surveyId: npsSurveyId,
        prompt: "How likely are you to recommend us to a friend or colleague?",
        type: "nps",
        required: true,
        order: 0,
      },
      {
        id: npsTextQ,
        surveyId: npsSurveyId,
        prompt: "What's the primary reason for your score?",
        type: "text",
        required: false,
        order: 1,
      },
    ])
    .run();

  const csatSurveyId = newId("sv");
  db.insert(surveys)
    .values({
      id: csatSurveyId,
      orgId,
      name: "Support CSAT",
      description: "Post-ticket customer satisfaction survey.",
      type: "csat",
      status: "live",
    })
    .run();
  const csatQ = newId("q");
  const csatTextQ = newId("q");
  db.insert(questions)
    .values([
      {
        id: csatQ,
        surveyId: csatSurveyId,
        prompt: "How satisfied were you with the support you received?",
        type: "csat",
        required: true,
        order: 0,
      },
      {
        id: csatTextQ,
        surveyId: csatSurveyId,
        prompt: "How could we improve?",
        type: "text",
        required: false,
        order: 1,
      },
    ])
    .run();

  /* ---- responses ---- */
  const now = Date.now();
  const DAY = 86400000;
  const total = 210;
  let analyzedCount = 0;

  for (let i = 0; i < total; i++) {
    const isNps = i < 130; // ~130 NPS, ~80 CSAT
    const surveyId = isNps ? npsSurveyId : csatSurveyId;
    const textQId = isNps ? npsTextQ : csatTextQ;
    const scoreQId = isNps ? npsQ : csatQ;

    // Bias the mix slightly toward positive, then neutral, then negative.
    const roll = rand();
    const sentiment: Sentiment =
      roll < 0.5 ? "positive" : roll < 0.78 ? "neutral" : "negative";
    const candidates = COMMENTS.filter((c) => c.sentiment === sentiment);
    const hasComment = chance(0.85);
    const comment = hasComment ? pick(candidates).text : null;

    const submittedAt = new Date(now - randInt(0, 119) * DAY - randInt(0, DAY));
    const npsScore = isNps ? npsFor(sentiment) : null;
    const csatScore = isNps ? null : csatFor(sentiment);
    const segment = {
      plan: pick(PLANS),
      region: pick(REGIONS),
      channel: pick(CHANNELS),
    };

    const responseId = newId("resp");

    // Analyze ~60% of commented responses now (rules); leave the rest for the
    // in-app AI batch to demo the analysis pipeline.
    let storedSentiment: Sentiment | null = null;
    let summary: string | null = null;
    let analysisSource: "none" | "rules" | "llm" = "none";
    let matchedThemes: string[] = [];

    if (comment && chance(0.6)) {
      const result = ruleAnalyze(comment, themeRows);
      storedSentiment = result.sentiment;
      summary = result.summary;
      analysisSource = "rules";
      matchedThemes = result.themes;
      analyzedCount++;
    }

    db.insert(responses)
      .values({
        id: responseId,
        orgId,
        surveyId,
        submittedAt,
        npsScore,
        csatScore,
        comment,
        sentiment: storedSentiment,
        summary,
        segmentJson: segment,
        analysisSource,
      })
      .run();

    // answers
    db.insert(answers)
      .values({
        id: newId("ans"),
        responseId,
        questionId: scoreQId,
        valueNumber: (isNps ? npsScore : csatScore) ?? null,
      })
      .run();
    if (comment) {
      db.insert(answers)
        .values({
          id: newId("ans"),
          responseId,
          questionId: textQId,
          valueText: comment,
        })
        .run();
    }

    // theme links from rule analysis
    for (const name of matchedThemes) {
      const themeId = themeIdByName.get(name);
      if (!themeId) continue;
      db.insert(responseThemes)
        .values({ responseId, themeId, source: "ai", confidence: 0.5 })
        .onConflictDoNothing()
        .run();
    }
  }

  console.log(`Seeded:`);
  console.log(`  • 1 organization (Acme SaaS)`);
  console.log(`  • ${userDefs.length} users (password: "password123")`);
  console.log(`  • ${THEME_DEFS.length} themes`);
  console.log(`  • 2 surveys (NPS + CSAT)`);
  console.log(`  • ${total} responses (${analyzedCount} pre-analyzed via rules)`);
  console.log(`\nLogin with admin@acme.test / password123`);
}

main();
