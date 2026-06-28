"use client";

import { useState } from "react";

export function CopyLink({ path }: { path: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex items-center gap-2">
      <code className="truncate rounded-md bg-slate-100 px-2 py-1 text-xs text-slate-600">
        {path}
      </code>
      <button
        onClick={() => {
          const url =
            typeof window !== "undefined"
              ? `${window.location.origin}${path}`
              : path;
          navigator.clipboard?.writeText(url);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        }}
        className="rounded-lg border border-[var(--color-border)] px-3 py-1 text-xs font-medium hover:bg-slate-50"
      >
        {copied ? "Copied!" : "Copy link"}
      </button>
    </div>
  );
}
