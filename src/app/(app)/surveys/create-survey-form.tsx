"use client";

import { useActionState, useState } from "react";
import { createSurvey, type SurveyState } from "@/app/actions/surveys";

const initial: SurveyState = {};

export function CreateSurveyForm() {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(createSurvey, initial);

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-brand)] px-4 py-2 text-sm font-medium text-white transition hover:opacity-90"
      >
        + New survey
      </button>
    );
  }

  return (
    <form
      action={formAction}
      className="space-y-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium">
          Name
          <input
            name="name"
            required
            placeholder="e.g. Product NPS — Q3"
            className="mt-1 w-full rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-brand)]"
          />
        </label>
        <label className="text-sm font-medium">
          Type
          <select
            name="type"
            defaultValue="nps"
            className="mt-1 w-full rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-brand)]"
          >
            <option value="nps">NPS (0–10)</option>
            <option value="csat">CSAT (1–5)</option>
            <option value="custom">Custom</option>
          </select>
        </label>
      </div>
      <label className="block text-sm font-medium">
        Description
        <textarea
          name="description"
          rows={2}
          placeholder="Optional context shown on the public form"
          className="mt-1 w-full rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-brand)]"
        />
      </label>
      {state.error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
          {state.error}
        </p>
      )}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-[var(--color-brand)] px-4 py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-50"
        >
          {pending ? "Creating…" : "Create survey"}
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-lg border border-[var(--color-border)] px-4 py-2 text-sm font-medium hover:bg-slate-50"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
