"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  analyzeResponse,
  assignTheme,
  removeTheme,
} from "@/app/actions/responses";

type Theme = { id: string; name: string; color: string };

export function AnalyzeOneButton({ responseId }: { responseId: string }) {
  const [isPending, startTransition] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  const router = useRouter();
  return (
    <div className="flex items-center gap-2">
      <button
        onClick={() =>
          startTransition(async () => {
            const res = await analyzeResponse(responseId);
            if (res.ok) {
              setMsg(`Analyzed via ${res.source}`);
              router.refresh();
            } else {
              setMsg(res.error ?? "Failed");
            }
          })
        }
        disabled={isPending}
        className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-brand)] px-3 py-1.5 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-50"
      >
        {isPending ? "Analyzing…" : "Run AI analysis"}
      </button>
      {msg && <span className="text-xs text-[var(--color-muted)]">{msg}</span>}
    </div>
  );
}

export function ThemeTagger({
  responseId,
  assigned,
  all,
}: {
  responseId: string;
  assigned: Theme[];
  all: Theme[];
}) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const assignedIds = new Set(assigned.map((t) => t.id));
  const available = all.filter((t) => !assignedIds.has(t.id));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {assigned.length === 0 && (
          <span className="text-sm text-[var(--color-muted)]">
            No themes assigned
          </span>
        )}
        {assigned.map((t) => (
          <span
            key={t.id}
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium"
            style={{ backgroundColor: `${t.color}1a`, color: t.color }}
          >
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: t.color }}
            />
            {t.name}
            <button
              onClick={() =>
                startTransition(async () => {
                  await removeTheme(responseId, t.id);
                  router.refresh();
                })
              }
              disabled={isPending}
              className="ml-1 text-current opacity-60 hover:opacity-100"
              aria-label={`Remove ${t.name}`}
            >
              ×
            </button>
          </span>
        ))}
      </div>
      {available.length > 0 && (
        <select
          defaultValue=""
          disabled={isPending}
          onChange={(e) => {
            const themeId = e.target.value;
            if (!themeId) return;
            e.target.value = "";
            startTransition(async () => {
              await assignTheme(responseId, themeId);
              router.refresh();
            });
          }}
          className="rounded-lg border border-[var(--color-border)] bg-white px-3 py-1.5 text-sm outline-none focus:border-[var(--color-brand)]"
        >
          <option value="">+ Add theme…</option>
          {available.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}
