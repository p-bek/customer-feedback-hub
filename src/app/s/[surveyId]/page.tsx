import { notFound } from "next/navigation";
import { getLiveSurvey } from "@/lib/queries";
import { PublicForm } from "./public-form";

export default async function PublicSurveyPage({
  params,
}: {
  params: Promise<{ surveyId: string }>;
}) {
  const { surveyId } = await params;
  const survey = getLiveSurvey(surveyId);
  if (!survey) notFound();

  const scoreQ = survey.questions.find(
    (q) => q.type === "nps" || q.type === "csat",
  );
  const textQ = survey.questions.find((q) => q.type === "text");

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg">
        <div className="mb-6 flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--color-brand)] text-sm font-bold text-white">
            CF
          </div>
          <span className="text-sm font-medium text-[var(--color-muted)]">
            Customer Feedback Hub
          </span>
        </div>
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-8 shadow-sm">
          <h1 className="text-2xl font-bold">{survey.name}</h1>
          {survey.description && (
            <p className="mt-2 text-sm text-[var(--color-muted)]">
              {survey.description}
            </p>
          )}
          <div className="mt-8">
            <PublicForm
              surveyId={survey.id}
              type={survey.type}
              scorePrompt={
                scoreQ?.prompt ??
                (survey.type === "csat"
                  ? "How satisfied are you?"
                  : "How likely are you to recommend us?")
              }
              textPrompt={textQ?.prompt ?? "Tell us more"}
            />
          </div>
        </div>
        <p className="mt-4 text-center text-xs text-[var(--color-muted)]">
          Your response is anonymous.
        </p>
      </div>
    </div>
  );
}
