import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { listSurveys } from "@/lib/queries";
import { Card, StatusBadge, EmptyState } from "@/components/ui";
import { CreateSurveyForm } from "./create-survey-form";
import { formatDate } from "@/lib/utils";

export default async function SurveysPage() {
  const user = await requireUser();
  const surveys = listSurveys(user.orgId);
  const isAdmin = can(user.role, "manage_surveys");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Surveys</h1>
        <p className="text-sm text-[var(--color-muted)]">
          Collect NPS, CSAT, and open-ended feedback
        </p>
      </div>

      {isAdmin && <CreateSurveyForm />}

      {surveys.length === 0 ? (
        <EmptyState
          title="No surveys yet"
          description={
            isAdmin
              ? "Create your first survey to start collecting feedback."
              : "An admin hasn't created any surveys yet."
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {surveys.map((s) => (
            <Link key={s.id} href={`/surveys/${s.id}`}>
              <Card className="h-full p-5 transition hover:border-[var(--color-brand)] hover:shadow-md">
                <div className="flex items-start justify-between gap-2">
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-slate-600">
                    {s.type}
                  </span>
                  <StatusBadge status={s.status} />
                </div>
                <h3 className="mt-3 font-semibold">{s.name}</h3>
                {s.description && (
                  <p className="mt-1 line-clamp-2 text-sm text-[var(--color-muted)]">
                    {s.description}
                  </p>
                )}
                <div className="mt-4 flex items-center justify-between text-sm text-[var(--color-muted)]">
                  <span>{s.responseCount.toLocaleString()} responses</span>
                  <span>{formatDate(s.createdAt)}</span>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
