import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { Sentiment } from "@/db/schema";

export function Card({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-sm",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  subtitle,
  action,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-[var(--color-border)] px-5 py-4">
      <div>
        <h3 className="font-semibold text-[var(--color-foreground)]">{title}</h3>
        {subtitle && (
          <p className="mt-0.5 text-sm text-[var(--color-muted)]">{subtitle}</p>
        )}
      </div>
      {action}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  accent,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  accent?: "brand" | "positive" | "neutral" | "negative";
}) {
  const accentColor =
    accent === "positive"
      ? "text-[var(--color-positive)]"
      : accent === "negative"
        ? "text-[var(--color-negative)]"
        : accent === "neutral"
          ? "text-[var(--color-neutral)]"
          : "text-[var(--color-foreground)]";
  return (
    <Card className="p-5">
      <p className="text-sm font-medium text-[var(--color-muted)]">{label}</p>
      <p className={cn("mt-2 text-3xl font-bold tracking-tight", accentColor)}>
        {value}
      </p>
      {hint && <p className="mt-1 text-sm text-[var(--color-muted)]">{hint}</p>}
    </Card>
  );
}

const buttonVariants = {
  primary:
    "bg-[var(--color-brand)] text-[var(--color-brand-foreground)] hover:opacity-90",
  secondary:
    "border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-foreground)] hover:bg-slate-50",
  danger: "bg-[var(--color-negative)] text-white hover:opacity-90",
  ghost: "text-[var(--color-foreground)] hover:bg-slate-100",
};

export function buttonClass(
  variant: keyof typeof buttonVariants = "primary",
  className?: string,
) {
  return cn(
    "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50",
    buttonVariants[variant],
    className,
  );
}

export function Button({
  children,
  variant = "primary",
  className,
  ...props
}: {
  children: ReactNode;
  variant?: keyof typeof buttonVariants;
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button className={buttonClass(variant, className)} {...props}>
      {children}
    </button>
  );
}

export function LinkButton({
  children,
  href,
  variant = "primary",
  className,
  ...props
}: {
  children: ReactNode;
  href: string;
  variant?: keyof typeof buttonVariants;
  className?: string;
} & Omit<React.ComponentProps<typeof Link>, "href" | "className">) {
  return (
    <Link href={href} className={buttonClass(variant, className)} {...props}>
      {children}
    </Link>
  );
}

export function Badge({
  children,
  color,
  className,
}: {
  children: ReactNode;
  color?: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium",
        className,
      )}
      style={
        color
          ? { backgroundColor: `${color}1a`, color }
          : undefined
      }
    >
      {color && (
        <span
          className="h-1.5 w-1.5 rounded-full"
          style={{ backgroundColor: color }}
        />
      )}
      {children}
    </span>
  );
}

const sentimentStyles: Record<Sentiment, string> = {
  positive: "bg-green-100 text-green-700",
  neutral: "bg-amber-100 text-amber-700",
  negative: "bg-red-100 text-red-700",
};

export function SentimentBadge({
  sentiment,
}: {
  sentiment: Sentiment | null | undefined;
}) {
  if (!sentiment)
    return (
      <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-500">
        Unanalyzed
      </span>
    );
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize",
        sentimentStyles[sentiment],
      )}
    >
      {sentiment}
    </span>
  );
}

export function ScorePill({
  type,
  nps,
  csat,
}: {
  type: string;
  nps: number | null;
  csat: number | null;
}) {
  if (nps != null) {
    const color =
      nps >= 9
        ? "bg-green-100 text-green-700"
        : nps >= 7
          ? "bg-amber-100 text-amber-700"
          : "bg-red-100 text-red-700";
    return (
      <span className={cn("rounded-md px-2 py-0.5 text-xs font-semibold", color)}>
        NPS {nps}
      </span>
    );
  }
  if (csat != null) {
    const color =
      csat >= 4
        ? "bg-green-100 text-green-700"
        : csat === 3
          ? "bg-amber-100 text-amber-700"
          : "bg-red-100 text-red-700";
    return (
      <span className={cn("rounded-md px-2 py-0.5 text-xs font-semibold", color)}>
        CSAT {csat}/5
      </span>
    );
  }
  return <span className="text-xs text-[var(--color-muted)]">{type}</span>;
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--color-border)] bg-[var(--color-surface)] px-6 py-16 text-center">
      <p className="text-base font-semibold text-[var(--color-foreground)]">
        {title}
      </p>
      {description && (
        <p className="mt-1 max-w-md text-sm text-[var(--color-muted)]">
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

const statusStyles: Record<string, string> = {
  live: "bg-green-100 text-green-700",
  draft: "bg-slate-100 text-slate-600",
  closed: "bg-red-100 text-red-700",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize",
        statusStyles[status] ?? "bg-slate-100 text-slate-600",
      )}
    >
      {status}
    </span>
  );
}
