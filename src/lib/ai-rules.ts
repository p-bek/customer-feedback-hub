import type { Sentiment } from "@/db/schema";

export type ThemeRef = { id: string; name: string; keywords?: string | null };

export type AnalysisResult = {
  sentiment: Sentiment;
  summary: string;
  /** Theme names (matched to existing themes where possible). */
  themes: string[];
  confidence: number;
  source: "rules" | "llm";
};

const POSITIVE_WORDS = [
  "love",
  "great",
  "excellent",
  "amazing",
  "awesome",
  "fantastic",
  "intuitive",
  "fast",
  "helpful",
  "easy",
  "smooth",
  "reliable",
  "best",
  "perfect",
  "happy",
  "delighted",
  "recommend",
  "wonderful",
  "responsive",
  "powerful",
];

const NEGATIVE_WORDS = [
  "hate",
  "bad",
  "terrible",
  "awful",
  "horrible",
  "slow",
  "buggy",
  "bug",
  "crash",
  "confusing",
  "expensive",
  "broken",
  "frustrating",
  "frustrated",
  "disappointed",
  "useless",
  "difficult",
  "hard",
  "poor",
  "lacking",
  "missing",
  "unreliable",
  "annoying",
  "worst",
  "complicated",
];

/** Default keyword sets keyed by theme name, used when a theme has none set. */
export const DEFAULT_THEME_KEYWORDS: Record<string, string[]> = {
  Pricing: ["price", "pricing", "expensive", "cost", "cheap", "billing", "plan"],
  Onboarding: ["onboard", "setup", "getting started", "tutorial", "learn"],
  Performance: ["slow", "fast", "lag", "speed", "performance", "loading"],
  Reliability: ["crash", "down", "outage", "bug", "broken", "error", "reliable"],
  "UI/UX": ["ui", "ux", "interface", "design", "layout", "confusing", "intuitive"],
  Support: ["support", "help", "ticket", "response", "agent", "service"],
  Features: ["feature", "missing", "wish", "request", "integration", "api"],
  Documentation: ["docs", "documentation", "guide", "example", "manual"],
};

function tokenize(text: string): string[] {
  return text.toLowerCase().match(/[a-z']+/g) ?? [];
}

export function ruleAnalyze(
  comment: string,
  themes: ThemeRef[],
): AnalysisResult {
  const lower = comment.toLowerCase();
  const tokens = new Set(tokenize(comment));

  let pos = 0;
  let neg = 0;
  for (const w of POSITIVE_WORDS) if (tokens.has(w)) pos++;
  for (const w of NEGATIVE_WORDS) if (tokens.has(w)) neg++;
  if (/\b(not|no|never|don't|doesn't|can't)\b/.test(lower) && pos > 0) {
    neg += 1;
  }

  let sentiment: Sentiment = "neutral";
  if (pos > neg) sentiment = "positive";
  else if (neg > pos) sentiment = "negative";

  const matched: string[] = [];
  for (const t of themes) {
    const keywords = (
      t.keywords?.split(",").map((k) => k.trim().toLowerCase()) ??
      DEFAULT_THEME_KEYWORDS[t.name]?.map((k) => k.toLowerCase()) ??
      [t.name.toLowerCase()]
    ).filter(Boolean);
    if (keywords.some((k) => k && lower.includes(k))) matched.push(t.name);
  }

  const summary =
    comment.length > 120 ? `${comment.slice(0, 117).trimEnd()}…` : comment;

  return {
    sentiment,
    summary,
    themes: matched,
    confidence: matched.length || pos + neg ? 0.5 : 0.3,
    source: "rules",
  };
}
