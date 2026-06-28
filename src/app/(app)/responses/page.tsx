import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import {
  listResponses,
  listSurveys,
  listThemes,
  segmentOptions,
  unanalyzedCount,
} from "@/lib/queries";
import { parseFilters, currentValues, type SearchParams } from "@/lib/filters";
import {
  Card,
  EmptyState,
  ScorePill,
  SentimentBadge,
  Badge,
  LinkButton,
} from "@/components/ui";
import { FilterBar } from "@/components/FilterBar";
import { AnalyzeBatchButton } from "@/components/AnalyzeBatchButton";
import { relativeTime } from "@/lib/utils";

const PAGE_SIZE = 25;

export default async function ResponsesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const user = await requireUser();
  const sp = await searchParams;
  const filters = parseFilters(sp);
  const page = Math.max(1, Number(Array.isArray(sp.page) ? sp.page[0] : sp.page) || 1);

  const { items, total } = listResponses(user.orgId, filters, {
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
  });
  const surveys = listSurveys(user.orgId);
  const themes = listThemes(user.orgId);
  const segments = segmentOptions(user.orgId);
  const pending = unanalyzedCount(user.orgId);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(currentValues(sp))) if (v) qs.set(k, v);
  const exportHref = `/api/responses?${qs.toString()}${qs.toString() ? "&" : ""}format=csv`;
  const pageHref = (p: number) => {
    const params = new URLSearchParams(qs);
    params.set("page", String(p));
    return `/responses?${params.toString()}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Responses</h1>
          <p className="text-sm text-[var(--color-muted)]">
            {total.toLocaleString()} responses
          </p>
        </div>
        <div className="flex items-center gap-3">
          {can(user.role, "run_analysis") && (
            <AnalyzeBatchButton pending={pending} />
          )}
          {can(user.role, "export") && (
            <LinkButton href={exportHref} variant="secondary">
              Export CSV
            </LinkButton>
          )}
        </div>
      </div>

      <FilterBar
        action="/responses"
        current={currentValues(sp)}
        surveys={surveys}
        themes={themes}
        plans={segments.plans}
        regions={segments.regions}
        channels={segments.channels}
        showSearch
        showSentiment
        showAnalyzed
      />

      {items.length === 0 ? (
        <EmptyState
          title="No responses found"
          description="Try adjusting or resetting your filters."
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-[var(--color-border)] bg-slate-50 text-left text-xs uppercase tracking-wide text-[var(--color-muted)]">
                <tr>
                  <th className="px-4 py-3 font-medium">Score</th>
                  <th className="px-4 py-3 font-medium">Comment</th>
                  <th className="px-4 py-3 font-medium">Sentiment</th>
                  <th className="px-4 py-3 font-medium">Themes</th>
                  <th className="px-4 py-3 font-medium">Segment</th>
                  <th className="px-4 py-3 font-medium">When</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {items.map((r) => (
                  <tr key={r.id} className="group hover:bg-slate-50">
                    <td className="px-4 py-3 align-top">
                      <ScorePill
                        type={r.surveyType}
                        nps={r.npsScore}
                        csat={r.csatScore}
                      />
                    </td>
                    <td className="max-w-md px-4 py-3 align-top">
                      <Link
                        href={`/responses/${r.id}`}
                        className="line-clamp-2 text-[var(--color-foreground)] group-hover:text-[var(--color-brand)]"
                      >
                        {r.comment || (
                          <span className="text-[var(--color-muted)] italic">
                            No comment
                          </span>
                        )}
                      </Link>
                    </td>
                    <td className="px-4 py-3 align-top">
                      <SentimentBadge sentiment={r.sentiment} />
                    </td>
                    <td className="px-4 py-3 align-top">
                      <div className="flex flex-wrap gap-1">
                        {r.themes.slice(0, 3).map((t) => (
                          <Badge key={t.id} color={t.color}>
                            {t.name}
                          </Badge>
                        ))}
                        {r.themes.length === 0 && (
                          <span className="text-xs text-[var(--color-muted)]">
                            —
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 align-top text-xs text-[var(--color-muted)]">
                      {r.segment?.plan && <div>{r.segment.plan}</div>}
                      {r.segment?.region && <div>{r.segment.region}</div>}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 align-top text-xs text-[var(--color-muted)]">
                      {relativeTime(r.submittedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-[var(--color-muted)]">
            Page {page} of {totalPages}
          </p>
          <div className="flex gap-2">
            {page > 1 && (
              <Link
                href={pageHref(page - 1)}
                className="rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm hover:bg-slate-50"
              >
                Previous
              </Link>
            )}
            {page < totalPages && (
              <Link
                href={pageHref(page + 1)}
                className="rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm hover:bg-slate-50"
              >
                Next
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
