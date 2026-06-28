import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { getSurvey, metricRows, recentComments } from "@/lib/queries";
import {
  csatBreakdown,
  npsBreakdown,
  npsLabel,
  sentimentSplit,
  trend,
} from "@/lib/metrics";
import {
  Card,
  CardHeader,
  StatCard,
  StatusBadge,
  SentimentBadge,
  ScorePill,
} from "@/components/ui";
import {
  CsatDistribution,
  NpsDistribution,
  TrendChart,
} from "@/components/charts";
import { CopyLink } from "@/components/CopyLink";
import { relativeTime } from "@/lib/utils";
import {
  publishSurvey,
  closeSurvey,
  reopenSurvey,
  addQuestion,
  deleteQuestion,
} from "@/app/actions/surveys";

export default async function SurveyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const survey = getSurvey(user.orgId, id);
  if (!survey) notFound();

  const isAdmin = can(user.role, "manage_surveys");
  const rows = metricRows(user.orgId, { surveyId: id });
  const nps = npsBreakdown(rows);
  const csat = csatBreakdown(rows);
  const sentiment = sentimentSplit(rows);
  const trendData = trend(rows, "week");
  const comments = recentComments(user.orgId, { surveyId: id }, 8);

  const npsDist = Array.from({ length: 11 }, (_, n) => ({
    score: String(n),
    count: rows.filter((r) => r.npsScore === n).length,
    band: n >= 9 ? "promoter" : n >= 7 ? "passive" : "detractor",
  }));
  const csatDist = [1, 2, 3, 4, 5].map((n) => ({
    score: `${n}★`,
    count: rows.filter((r) => r.csatScore === n).length,
  }));

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/surveys"
          className="text-sm font-medium text-[var(--color-brand)]"
        >
          ← Back to surveys
        </Link>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold">{survey.name}</h1>
          <StatusBadge status={survey.status} />
          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold uppercase text-slate-600">
            {survey.type}
          </span>
        </div>
        {isAdmin && (
          <div className="flex gap-2">
            {survey.status !== "live" && (
              <form action={publishSurvey}>
                <input type="hidden" name="id" value={survey.id} />
                <button className="rounded-lg bg-[var(--color-brand)] px-3 py-1.5 text-sm font-medium text-white hover:opacity-90">
                  Publish
                </button>
              </form>
            )}
            {survey.status === "live" && (
              <form action={closeSurvey}>
                <input type="hidden" name="id" value={survey.id} />
                <button className="rounded-lg border border-[var(--color-border)] px-3 py-1.5 text-sm font-medium hover:bg-slate-50">
                  Close
                </button>
              </form>
            )}
            {survey.status === "closed" && (
              <form action={reopenSurvey}>
                <input type="hidden" name="id" value={survey.id} />
                <button className="rounded-lg border border-[var(--color-border)] px-3 py-1.5 text-sm font-medium hover:bg-slate-50">
                  Reopen as draft
                </button>
              </form>
            )}
          </div>
        )}
      </div>

      {survey.status === "live" && (
        <Card className="p-4">
          <p className="mb-2 text-sm font-medium">Public response link</p>
          <CopyLink path={`/s/${survey.id}`} />
        </Card>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Responses" value={rows.length.toLocaleString()} />
        {survey.type === "csat" ? (
          <>
            <StatCard
              label="CSAT"
              value={csat.score != null ? `${csat.score}%` : "—"}
              hint={csat.average != null ? `Avg ${csat.average}/5` : undefined}
              accent={csat.score != null && csat.score >= 80 ? "positive" : "neutral"}
            />
            <StatCard label="Satisfied" value={csat.satisfied} accent="positive" />
            <StatCard label="Unsatisfied" value={csat.unsatisfied} accent="negative" />
          </>
        ) : (
          <>
            <StatCard
              label="NPS"
              value={nps.score ?? "—"}
              hint={npsLabel(nps.score)}
              accent={nps.score != null && nps.score >= 30 ? "positive" : "neutral"}
            />
            <StatCard label="Promoters" value={nps.promoters} accent="positive" />
            <StatCard label="Detractors" value={nps.detractors} accent="negative" />
          </>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title={survey.type === "csat" ? "Rating distribution" : "Score distribution"}
          />
          <div className="p-4">
            {survey.type === "csat" ? (
              <CsatDistribution data={csatDist} />
            ) : (
              <NpsDistribution data={npsDist} />
            )}
          </div>
        </Card>
        <Card>
          <CardHeader title="Trend" subtitle="Weekly" />
          <div className="p-4">
            <TrendChart data={trendData} />
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Comments"
            subtitle={`${sentiment.analyzed} analyzed`}
          />
          <ul className="divide-y divide-[var(--color-border)]">
            {comments.length === 0 && (
              <li className="px-5 py-8 text-center text-sm text-[var(--color-muted)]">
                No comments yet.
              </li>
            )}
            {comments.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/responses/${c.id}`}
                  className="flex items-start justify-between gap-4 px-5 py-4 hover:bg-slate-50"
                >
                  <p className="min-w-0 flex-1 text-sm">{c.comment}</p>
                  <div className="flex shrink-0 items-center gap-2">
                    <ScorePill type={c.surveyType} nps={c.npsScore} csat={c.csatScore} />
                    <SentimentBadge sentiment={c.sentiment} />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <CardHeader title="Questions" />
          <ul className="divide-y divide-[var(--color-border)]">
            {survey.questions.map((q) => (
              <li
                key={q.id}
                className="flex items-start justify-between gap-3 px-5 py-3"
              >
                <div>
                  <p className="text-sm">{q.prompt}</p>
                  <span className="text-xs uppercase text-[var(--color-muted)]">
                    {q.type}
                    {q.required ? " · required" : ""}
                  </span>
                </div>
                {isAdmin && survey.questions.length > 1 && (
                  <form action={deleteQuestion}>
                    <input type="hidden" name="id" value={q.id} />
                    <input type="hidden" name="surveyId" value={survey.id} />
                    <button
                      className="text-xs text-[var(--color-negative)] hover:underline"
                      aria-label="Delete question"
                    >
                      Remove
                    </button>
                  </form>
                )}
              </li>
            ))}
          </ul>
          {isAdmin && (
            <form action={addQuestion} className="space-y-2 border-t border-[var(--color-border)] p-4">
              <input type="hidden" name="surveyId" value={survey.id} />
              <input
                name="prompt"
                required
                placeholder="New question prompt"
                className="w-full rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-brand)]"
              />
              <div className="flex gap-2">
                <select
                  name="type"
                  defaultValue="text"
                  className="rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-brand)]"
                >
                  <option value="text">Text</option>
                  <option value="rating">Rating</option>
                  <option value="choice">Choice</option>
                </select>
                <button className="rounded-lg bg-[var(--color-brand)] px-4 py-2 text-sm font-medium text-white hover:opacity-90">
                  Add
                </button>
              </div>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
