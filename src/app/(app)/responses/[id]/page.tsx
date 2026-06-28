import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { getResponseDetail, listThemes } from "@/lib/queries";
import {
  Card,
  CardHeader,
  ScorePill,
  SentimentBadge,
  Badge,
} from "@/components/ui";
import { AnalyzeOneButton, ThemeTagger } from "@/components/ResponseTools";
import { formatDateTime } from "@/lib/utils";

export default async function ResponseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const r = getResponseDetail(user.orgId, id);
  if (!r) notFound();

  const allThemes = can(user.role, "manage_themes") ? listThemes(user.orgId) : [];

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/responses"
          className="text-sm font-medium text-[var(--color-brand)]"
        >
          ← Back to responses
        </Link>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold">Response</h1>
          <ScorePill type={r.surveyType} nps={r.npsScore} csat={r.csatScore} />
          <SentimentBadge sentiment={r.sentiment} />
        </div>
        {can(user.role, "run_analysis") && r.comment && (
          <AnalyzeOneButton responseId={r.id} />
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader
              title={r.surveyName}
              subtitle={`Submitted ${formatDateTime(r.submittedAt)}`}
            />
            <div className="space-y-5 p-5">
              {r.comment ? (
                <blockquote className="border-l-4 border-[var(--color-brand)] bg-slate-50 px-4 py-3 text-[var(--color-foreground)]">
                  “{r.comment}”
                </blockquote>
              ) : (
                <p className="text-sm text-[var(--color-muted)] italic">
                  No free-text comment was provided.
                </p>
              )}

              {r.summary && (
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-[var(--color-muted)]">
                    AI summary
                  </p>
                  <p className="mt-1 text-sm">{r.summary}</p>
                </div>
              )}

              {r.answers.length > 0 && (
                <div className="space-y-3">
                  <p className="text-xs font-medium uppercase tracking-wide text-[var(--color-muted)]">
                    Answers
                  </p>
                  {r.answers.map((a, i) => (
                    <div key={i} className="rounded-lg border border-[var(--color-border)] p-3">
                      <p className="text-sm font-medium">{a.prompt}</p>
                      <p className="mt-1 text-sm text-[var(--color-muted)]">
                        {a.valueText ?? a.valueNumber ?? "—"}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Themes" />
            <div className="p-5">
              {can(user.role, "manage_themes") ? (
                <ThemeTagger
                  responseId={r.id}
                  assigned={r.themes.map((t) => ({
                    id: t.id,
                    name: t.name,
                    color: t.color,
                  }))}
                  all={allThemes.map((t) => ({
                    id: t.id,
                    name: t.name,
                    color: t.color,
                  }))}
                />
              ) : r.themes.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {r.themes.map((t) => (
                    <Badge key={t.id} color={t.color}>
                      {t.name}
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[var(--color-muted)]">
                  No themes assigned
                </p>
              )}
            </div>
          </Card>

          <Card>
            <CardHeader title="Metadata" />
            <dl className="divide-y divide-[var(--color-border)] text-sm">
              <Meta label="Sentiment">
                <SentimentBadge sentiment={r.sentiment} />
              </Meta>
              <Meta label="Analysis source">
                <span className="capitalize">{r.analysisSource}</span>
              </Meta>
              <Meta label="Plan">{r.segmentJson?.plan ?? "—"}</Meta>
              <Meta label="Region">{r.segmentJson?.region ?? "—"}</Meta>
              <Meta label="Channel">{r.segmentJson?.channel ?? "—"}</Meta>
            </dl>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Meta({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between px-5 py-3">
      <dt className="text-[var(--color-muted)]">{label}</dt>
      <dd className="font-medium">{children}</dd>
    </div>
  );
}
