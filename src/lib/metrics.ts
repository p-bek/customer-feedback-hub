import type { Sentiment } from "@/db/schema";

export type MetricRow = {
  submittedAt: Date;
  npsScore: number | null;
  csatScore: number | null;
  sentiment: Sentiment | null;
};

export type NpsBreakdown = {
  promoters: number;
  passives: number;
  detractors: number;
  total: number;
  score: number | null; // -100..100, null when no data
};

export function npsBreakdown(rows: Pick<MetricRow, "npsScore">[]): NpsBreakdown {
  let promoters = 0;
  let passives = 0;
  let detractors = 0;
  for (const r of rows) {
    if (r.npsScore == null) continue;
    if (r.npsScore >= 9) promoters++;
    else if (r.npsScore >= 7) passives++;
    else detractors++;
  }
  const total = promoters + passives + detractors;
  const score =
    total === 0
      ? null
      : Math.round(((promoters - detractors) / total) * 100);
  return { promoters, passives, detractors, total, score };
}

export type CsatBreakdown = {
  satisfied: number; // 4-5
  neutral: number; // 3
  unsatisfied: number; // 1-2
  total: number;
  score: number | null; // % satisfied, 0..100
  average: number | null; // mean 1..5
};

export function csatBreakdown(
  rows: Pick<MetricRow, "csatScore">[],
): CsatBreakdown {
  let satisfied = 0;
  let neutral = 0;
  let unsatisfied = 0;
  let sum = 0;
  let total = 0;
  for (const r of rows) {
    if (r.csatScore == null) continue;
    total++;
    sum += r.csatScore;
    if (r.csatScore >= 4) satisfied++;
    else if (r.csatScore === 3) neutral++;
    else unsatisfied++;
  }
  return {
    satisfied,
    neutral,
    unsatisfied,
    total,
    score: total === 0 ? null : Math.round((satisfied / total) * 100),
    average: total === 0 ? null : Math.round((sum / total) * 100) / 100,
  };
}

export type SentimentSplit = {
  positive: number;
  neutral: number;
  negative: number;
  analyzed: number;
};

export function sentimentSplit(
  rows: Pick<MetricRow, "sentiment">[],
): SentimentSplit {
  const out: SentimentSplit = {
    positive: 0,
    neutral: 0,
    negative: 0,
    analyzed: 0,
  };
  for (const r of rows) {
    if (!r.sentiment) continue;
    out[r.sentiment]++;
    out.analyzed++;
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Trends over time                                                    */
/* ------------------------------------------------------------------ */
export type Granularity = "day" | "week" | "month";

function bucketKey(d: Date, g: Granularity): string {
  const y = d.getUTCFullYear();
  const m = `${d.getUTCMonth() + 1}`.padStart(2, "0");
  const day = `${d.getUTCDate()}`.padStart(2, "0");
  if (g === "month") return `${y}-${m}`;
  if (g === "week") {
    // ISO-ish week bucket keyed by the Monday of that week.
    const tmp = new Date(
      Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()),
    );
    const dow = (tmp.getUTCDay() + 6) % 7; // Mon=0
    tmp.setUTCDate(tmp.getUTCDate() - dow);
    return `${tmp.getUTCFullYear()}-${`${tmp.getUTCMonth() + 1}`.padStart(2, "0")}-${`${tmp.getUTCDate()}`.padStart(2, "0")}`;
  }
  return `${y}-${m}-${day}`;
}

export type TrendPoint = {
  bucket: string;
  responses: number;
  nps: number | null;
  csat: number | null;
};

export function trend(rows: MetricRow[], g: Granularity = "week"): TrendPoint[] {
  const map = new Map<string, MetricRow[]>();
  for (const r of rows) {
    const key = bucketKey(r.submittedAt, g);
    const arr = map.get(key);
    if (arr) arr.push(r);
    else map.set(key, [r]);
  }
  return [...map.entries()]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([bucket, group]) => ({
      bucket,
      responses: group.length,
      nps: npsBreakdown(group).score,
      csat: csatBreakdown(group).score,
    }));
}

export function npsLabel(score: number | null): string {
  if (score == null) return "No data";
  if (score >= 50) return "Excellent";
  if (score >= 30) return "Great";
  if (score >= 0) return "Good";
  return "Needs work";
}
