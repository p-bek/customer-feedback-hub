"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { analyzeBatch } from "@/app/actions/responses";

export function AnalyzeBatchButton({ pending }: { pending: number }) {
  const [isPending, startTransition] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  const router = useRouter();

  if (pending === 0) {
    return (
      <span className="text-sm text-[var(--color-muted)]">
        All comments analyzed
      </span>
    );
  }

  return (
    <div className="flex items-center gap-3">
      {msg && <span className="text-sm text-[var(--color-muted)]">{msg}</span>}
      <button
        onClick={() =>
          startTransition(async () => {
            setMsg(null);
            const res = await analyzeBatch(25);
            if (res.ok) {
              setMsg(
                `Analyzed ${res.processed} (${res.llm} via LLM, ${
                  res.processed - res.llm
                } via rules)`,
              );
              router.refresh();
            }
          })
        }
        disabled={isPending}
        className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-brand)] px-4 py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-50"
      >
        {isPending ? "Analyzing…" : `Analyze ${Math.min(pending, 25)} pending`}
      </button>
    </div>
  );
}
