"use client";

import { useActionState, useState } from "react";
import { submitResponse, type SubmitState } from "@/app/actions/responses";
import { cn } from "@/lib/utils";

const initial: SubmitState = {};

export function PublicForm({
  surveyId,
  type,
  scorePrompt,
  textPrompt,
}: {
  surveyId: string;
  type: string;
  scorePrompt: string;
  textPrompt: string;
}) {
  const [state, formAction, pending] = useActionState(submitResponse, initial);
  const [score, setScore] = useState<number | null>(null);

  const isNps = type !== "csat";
  const range = isNps
    ? Array.from({ length: 11 }, (_, i) => i)
    : [1, 2, 3, 4, 5];

  return (
    <form action={formAction} className="space-y-8">
      <input type="hidden" name="surveyId" value={surveyId} />
      <input type="hidden" name={isNps ? "nps" : "csat"} value={score ?? ""} />

      <div>
        <label className="block text-base font-medium text-[var(--color-foreground)]">
          {scorePrompt}
        </label>
        <div className={cn("mt-4 grid gap-2", isNps ? "grid-cols-11" : "grid-cols-5")}>
          {range.map((n) => (
            <button
              type="button"
              key={n}
              onClick={() => setScore(n)}
              className={cn(
                "aspect-square rounded-lg border text-sm font-semibold transition",
                score === n
                  ? "border-[var(--color-brand)] bg-[var(--color-brand)] text-white"
                  : "border-[var(--color-border)] bg-white hover:border-[var(--color-brand)]",
              )}
            >
              {n}
            </button>
          ))}
        </div>
        <div className="mt-2 flex justify-between text-xs text-[var(--color-muted)]">
          <span>{isNps ? "Not likely" : "Very unsatisfied"}</span>
          <span>{isNps ? "Extremely likely" : "Very satisfied"}</span>
        </div>
      </div>

      <div>
        <label htmlFor="comment" className="block text-base font-medium">
          {textPrompt}
        </label>
        <textarea
          id="comment"
          name="comment"
          rows={4}
          placeholder="Your feedback helps us improve…"
          className="mt-3 w-full rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)]"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium text-[var(--color-muted)]">
          Plan
          <select
            name="plan"
            defaultValue="Pro"
            className="mt-1 w-full rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm text-[var(--color-foreground)] outline-none focus:border-[var(--color-brand)]"
          >
            <option>Free</option>
            <option>Pro</option>
            <option>Enterprise</option>
          </select>
        </label>
        <label className="text-sm font-medium text-[var(--color-muted)]">
          Region
          <select
            name="region"
            defaultValue="NA"
            className="mt-1 w-full rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm text-[var(--color-foreground)] outline-none focus:border-[var(--color-brand)]"
          >
            <option>NA</option>
            <option>EU</option>
            <option>APAC</option>
          </select>
        </label>
      </div>
      <input type="hidden" name="channel" value="web" />

      {state.error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-lg bg-[var(--color-brand)] px-4 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
      >
        {pending ? "Submitting…" : "Submit feedback"}
      </button>
    </form>
  );
}
