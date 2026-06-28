import Link from "next/link";
import { requireUser } from "@/lib/auth";
import {
  metricRows,
  themeBreakdown,
  recentComments,
  listSurveys,
  segmentOptions,
} from "@/lib/queries";
import {
  csatBreakdown,
  npsBreakdown,
  npsLabel,
  sentimentSplit,
  trend,
} from "@/lib/metrics";
import { parseFilters, currentValues, type SearchParams } from "@/lib/filters";
import { Card, CardHeader, StatCard, SentimentBadge, ScorePill } from "@/components/ui";
import { FilterBar } from "@/components/FilterBar";
import {
  SentimentDonut,
  ThemeBar,
  TrendChart,
  VolumeChart,
} from "@/components/charts";
import { relativeTime } from "@/lib/utils";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const user = await requireUser();
  const sp = await searchParams;
  const filters = parseFilters(sp);

  const rows = metricRows(user.orgId, filters);
  const nps = npsBreakdown(rows);
  const csat = csatBreakdown(rows);
  const sentiment = sentimentSplit(rows);
  const trendData = trend(rows, "week");
  const themes = themeBreakdown(user.orgId, filters).slice(0, 8);
  const comments = recentComments(user.orgId, filters, 6);
  const surveys = listSurveys(user.orgId);
  const segments = segmentOptions(user.orgId);

  const positivePct =
    sentiment.analyzed > 0
      ? Math.round((sentiment.positive / sentiment.analyzed) * 100)
      : null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Overview</h1>
          <p className="text-sm text-[var(--color-muted)]">
            Voice of the customer across {rows.length.toLocaleString()} responses
          </p>
        </div>
      </div>

      <FilterBar
        action="/"
        current={currentValues(sp)}
        surveys={surveys}
        plans={segments.plans}
        regions={segments.regions}
        channels={segments.channels}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="NPS"
          value={nps.score ?? "—"}
          hint={`${npsLabel(nps.score)} · ${nps.total} scored`}
          accent={
            nps.score == null
              ? undefined
              : nps.score >= 30
                ? "positive"
                : nps.score < 0
                  ? "negative"
                  : "neutral"
          }
        />
        <StatCard
          label="CSAT"
          value={csat.score != null ? `${csat.score}%` : "—"}
          hint={
            csat.average != null
              ? `Avg ${csat.average}/5 · ${csat.total} scored`
              : "No CSAT data"
          }
          accent={
            csat.score == null
              ? undefined
              : csat.score >= 80
                ? "positive"
                : csat.score < 60
                  ? "negative"
                  : "neutral"
          }
        />
        <StatCard
          label="Responses"
          value={rows.length.toLocaleString()}
          hint={`${sentiment.analyzed} analyzed comments`}
        />
        <StatCard
          label="Positive sentiment"
          value={positivePct != null ? `${positivePct}%` : "—"}
          hint={`${sentiment.positive} positive · ${sentiment.negative} negative`}
          accent={
            positivePct == null
              ? undefined
              : positivePct >= 60
                ? "positive"
                : positivePct < 40
                  ? "negative"
                  : "neutral"
          }
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="NPS & CSAT trend"
            subtitle="Weekly, over the selected period"
          />
          <div className="p-4">
            <TrendChart data={trendData} />
          </div>
        </Card>
        <Card>
          <CardHeader title="Sentiment split" subtitle="Of analyzed comments" />
          <div className="p-4">
            <SentimentDonut
              data={[
                { name: "Positive", value: sentiment.positive },
                { name: "Neutral", value: sentiment.neutral },
                { name: "Negative", value: sentiment.negative },
              ]}
            />
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Response volume" subtitle="Weekly submissions" />
          <div className="p-4">
            <VolumeChart data={trendData} />
          </div>
        </Card>
        <Card>
          <CardHeader
            title="Top themes"
            subtitle="By tagged responses"
            action={
              <Link
                href="/themes"
                className="text-sm font-medium text-[var(--color-brand)]"
              >
                View all
              </Link>
            }
          />
          <div className="p-4">
            <ThemeBar
              data={themes.map((t) => ({
                name: t.name,
                value: t.count,
                color: t.color,
              }))}
            />
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Recent comments"
          action={
            <Link
              href="/responses"
              className="text-sm font-medium text-[var(--color-brand)]"
            >
              View all responses
            </Link>
          }
        />
        <ul className="divide-y divide-[var(--color-border)]">
          {comments.length === 0 && (
            <li className="px-5 py-8 text-center text-sm text-[var(--color-muted)]">
              No comments match these filters.
            </li>
          )}
          {comments.map((c) => (
            <li key={c.id}>
              <Link
                href={`/responses/${c.id}`}
                className="flex items-start justify-between gap-4 px-5 py-4 transition hover:bg-slate-50"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm text-[var(--color-foreground)]">
                    {c.comment}
                  </p>
                  <p className="mt-1 text-xs text-[var(--color-muted)]">
                    {relativeTime(c.submittedAt)}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <ScorePill
                    type={c.surveyType}
                    nps={c.npsScore}
                    csat={c.csatScore}
                  />
                  <SentimentBadge sentiment={c.sentiment} />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
