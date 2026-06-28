import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { listThemesWithStats } from "@/lib/queries";
import { Card, EmptyState } from "@/components/ui";
import { CreateThemeForm, EditThemeControls } from "./theme-forms";
import { pct } from "@/lib/utils";

export default async function ThemesPage() {
  const user = await requireUser();
  const themes = listThemesWithStats(user.orgId);
  const canManage = can(user.role, "manage_themes");
  const maxTotal = Math.max(1, ...themes.map((t) => t.total));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Themes</h1>
          <p className="text-sm text-[var(--color-muted)]">
            Volume and sentiment per topic
          </p>
        </div>
        {canManage && <CreateThemeForm />}
      </div>

      {themes.length === 0 ? (
        <EmptyState
          title="No themes yet"
          description="Themes are created automatically during AI analysis, or you can add your own."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {themes.map((t) => (
            <Card key={t.id} className="p-5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: t.color }}
                  />
                  <Link
                    href={`/responses?theme=${t.id}`}
                    className="font-semibold hover:text-[var(--color-brand)]"
                  >
                    {t.name}
                  </Link>
                </div>
                <span className="text-sm font-semibold">{t.total}</span>
              </div>

              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${pct(t.total, maxTotal)}%`,
                    backgroundColor: t.color,
                  }}
                />
              </div>

              <div className="mt-3 flex items-center gap-3 text-xs text-[var(--color-muted)]">
                <span className="text-[var(--color-positive)]">
                  ▲ {t.positive}
                </span>
                <span className="text-[var(--color-neutral)]">● {t.neutral}</span>
                <span className="text-[var(--color-negative)]">▼ {t.negative}</span>
              </div>

              {t.total > 0 && (
                <div className="mt-2 flex h-1.5 w-full overflow-hidden rounded-full">
                  <div
                    className="bg-[var(--color-positive)]"
                    style={{ width: `${pct(t.positive, t.total)}%` }}
                  />
                  <div
                    className="bg-[var(--color-neutral)]"
                    style={{ width: `${pct(t.neutral, t.total)}%` }}
                  />
                  <div
                    className="bg-[var(--color-negative)]"
                    style={{ width: `${pct(t.negative, t.total)}%` }}
                  />
                </div>
              )}

              {t.keywords && (
                <p className="mt-3 text-xs text-[var(--color-muted)]">
                  Keywords: {t.keywords}
                </p>
              )}

              {canManage && (
                <div className="mt-4 border-t border-[var(--color-border)] pt-3">
                  <EditThemeControls
                    id={t.id}
                    name={t.name}
                    color={t.color}
                    keywords={t.keywords}
                  />
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
