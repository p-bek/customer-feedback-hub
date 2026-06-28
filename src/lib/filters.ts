import type { ResponseFilters } from "./queries";
import type { Sentiment } from "@/db/schema";

export type SearchParams = Record<string, string | string[] | undefined>;

function one(v: string | string[] | undefined): string | undefined {
  if (Array.isArray(v)) return v[0];
  return v || undefined;
}

const SENTIMENTS: Sentiment[] = ["positive", "neutral", "negative"];

export function parseFilters(sp: SearchParams): ResponseFilters {
  const sentiment = one(sp.sentiment);
  const analyzed = one(sp.analyzed);
  return {
    surveyId: one(sp.survey),
    sentiment: SENTIMENTS.includes(sentiment as Sentiment)
      ? (sentiment as Sentiment)
      : undefined,
    themeId: one(sp.theme),
    plan: one(sp.plan),
    region: one(sp.region),
    channel: one(sp.channel),
    search: one(sp.q),
    analyzed:
      analyzed === "analyzed" || analyzed === "unanalyzed"
        ? analyzed
        : undefined,
  };
}

/** Current values for re-rendering the filter bar. */
export function currentValues(sp: SearchParams): Record<string, string | undefined> {
  return {
    survey: one(sp.survey),
    sentiment: one(sp.sentiment),
    theme: one(sp.theme),
    plan: one(sp.plan),
    region: one(sp.region),
    channel: one(sp.channel),
    q: one(sp.q),
    analyzed: one(sp.analyzed),
  };
}
