"use client";

import { useActionState, useState, useRef } from "react";
import { createUser, updateUserRole, type UserState } from "@/app/actions/users";
import { ALL_ROLES, ROLE_LABELS } from "@/lib/rbac";
import type { Role } from "@/db/schema";

const initial: UserState = {};

export function RoleSelect({
  id,
  role,
  disabled,
}: {
  id: string;
  role: Role;
  disabled?: boolean;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  return (
    <form action={updateUserRole} ref={formRef}>
      <input type="hidden" name="id" value={id} />
      <select
        name="role"
        defaultValue={role}
        disabled={disabled}
        onChange={() => formRef.current?.requestSubmit()}
        className="rounded-lg border border-[var(--color-border)] bg-white px-3 py-1.5 text-sm outline-none focus:border-[var(--color-brand)] disabled:opacity-50"
      >
        {ALL_ROLES.map((r) => (
          <option key={r} value={r}>
            {ROLE_LABELS[r]}
          </option>
        ))}
      </select>
    </form>
  );
}

export function AddUserForm() {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(createUser, initial);

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-brand)] px-4 py-2 text-sm font-medium text-white transition hover:opacity-90"
      >
        + Add user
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
          className="mt-1 block w-40 rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-brand)]"
        />
      </label>
      <label className="text-sm font-medium">
        Email
        <input
          name="email"
          type="email"
          required
          className="mt-1 block w-52 rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-brand)]"
        />
      </label>
      <label className="text-sm font-medium">
        Password
        <input
          name="password"
          type="text"
          required
          minLength={8}
          placeholder="min 8 chars"
          className="mt-1 block w-40 rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-brand)]"
        />
      </label>
      <label className="text-sm font-medium">
        Role
        <select
          name="role"
          defaultValue="viewer"
          className="mt-1 block rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-brand)]"
        >
          {ALL_ROLES.map((r) => (
            <option key={r} value={r}>
              {ROLE_LABELS[r]}
            </option>
          ))}
        </select>
      </label>
      {state.error && (
        <p className="w-full rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
          {state.error}
        </p>
      )}
      {state.ok && (
        <p className="w-full rounded-lg bg-green-50 px-3 py-2 text-sm text-green-600">
          User created.
        </p>
      )}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-[var(--color-brand)] px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
        >
          {pending ? "Adding…" : "Add user"}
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
