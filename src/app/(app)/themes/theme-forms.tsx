"use client";

import { useActionState, useState } from "react";
import {
  createTheme,
  updateTheme,
  deleteTheme,
  type ThemeState,
} from "@/app/actions/themes";

const initial: ThemeState = {};

export function CreateThemeForm() {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(createTheme, initial);

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-brand)] px-4 py-2 text-sm font-medium text-white transition hover:opacity-90"
      >
        + New theme
      </button>
    );
  }

  return (
    <form
      action={formAction}
      className="flex flex-wrap items-end gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4"
    >
      <label className="text-sm font-medium">
        Name
        <input
          name="name"
          required
          placeholder="e.g. Mobile app"
          className="mt-1 block w-44 rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-brand)]"
        />
      </label>
      <label className="text-sm font-medium">
        Color
        <input
          type="color"
          name="color"
          defaultValue="#6366f1"
          className="mt-1 block h-10 w-16 rounded-lg border border-[var(--color-border)]"
        />
      </label>
      <label className="flex-1 text-sm font-medium">
        Keywords (for rule-based tagging)
        <input
          name="keywords"
          placeholder="comma,separated,keywords"
          className="mt-1 block w-full rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-brand)]"
        />
      </label>
      {state.error && (
        <p className="w-full rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
          {state.error}
        </p>
      )}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-[var(--color-brand)] px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
        >
          {pending ? "Saving…" : "Create"}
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

export function EditThemeControls({
  id,
  name,
  color,
  keywords,
}: {
  id: string;
  name: string;
  color: string;
  keywords: string | null;
}) {
  const [editing, setEditing] = useState(false);

  if (!editing) {
    return (
      <div className="flex gap-3 text-xs">
        <button
          onClick={() => setEditing(true)}
          className="font-medium text-[var(--color-brand)] hover:underline"
        >
          Edit
        </button>
        <form action={deleteTheme}>
          <input type="hidden" name="id" value={id} />
          <button className="font-medium text-[var(--color-negative)] hover:underline">
            Delete
          </button>
        </form>
      </div>
    );
  }

  return (
    <form
      action={updateTheme}
      className="mt-3 space-y-2 rounded-lg border border-[var(--color-border)] p-3"
    >
      <input type="hidden" name="id" value={id} />
      <div className="flex items-center gap-2">
        <input
          name="name"
          defaultValue={name}
          required
          className="flex-1 rounded-lg border border-[var(--color-border)] px-2 py-1 text-sm outline-none focus:border-[var(--color-brand)]"
        />
        <input
          type="color"
          name="color"
          defaultValue={color}
          className="h-8 w-10 rounded border border-[var(--color-border)]"
        />
      </div>
      <input
        name="keywords"
        defaultValue={keywords ?? ""}
        placeholder="keywords"
        className="w-full rounded-lg border border-[var(--color-border)] px-2 py-1 text-sm outline-none focus:border-[var(--color-brand)]"
      />
      <div className="flex gap-2">
        <button className="rounded-lg bg-[var(--color-brand)] px-3 py-1 text-xs font-medium text-white hover:opacity-90">
          Save
        </button>
        <button
          type="button"
          onClick={() => setEditing(false)}
          className="rounded-lg border border-[var(--color-border)] px-3 py-1 text-xs font-medium hover:bg-slate-50"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
