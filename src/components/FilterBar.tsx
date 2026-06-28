import Link from "next/link";

type Option = { value: string; label: string };

function Select({
  name,
  label,
  value,
  options,
  allLabel,
}: {
  name: string;
  label: string;
  value?: string;
  options: Option[];
  allLabel: string;
}) {
  return (
    <label className="flex flex-col gap-1 text-xs font-medium text-[var(--color-muted)]">
      {label}
      <select
        name={name}
        defaultValue={value ?? ""}
        className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-foreground)] outline-none focus:border-[var(--color-brand)]"
      >
        <option value="">{allLabel}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export type FilterBarProps = {
  action: string;
  current: Record<string, string | undefined>;
  surveys?: { id: string; name: string }[];
  themes?: { id: string; name: string }[];
  plans?: string[];
  regions?: string[];
  channels?: string[];
  showSearch?: boolean;
  showSentiment?: boolean;
  showAnalyzed?: boolean;
};

export function FilterBar({
  action,
  current,
  surveys,
  themes,
  plans,
  regions,
  channels,
  showSearch,
  showSentiment,
  showAnalyzed,
}: FilterBarProps) {
  return (
    <form
      action={action}
      method="get"
      className="flex flex-wrap items-end gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4"
    >
      {showSearch && (
        <label className="flex min-w-[200px] flex-1 flex-col gap-1 text-xs font-medium text-[var(--color-muted)]">
          Search comments
          <input
            type="search"
            name="q"
            defaultValue={current.q ?? ""}
            placeholder="Search…"
            className="rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-brand)]"
          />
        </label>
      )}
      {surveys && surveys.length > 0 && (
        <Select
          name="survey"
          label="Survey"
          value={current.survey}
          allLabel="All surveys"
          options={surveys.map((s) => ({ value: s.id, label: s.name }))}
        />
      )}
      {showSentiment && (
        <Select
          name="sentiment"
          label="Sentiment"
          value={current.sentiment}
          allLabel="All sentiment"
          options={[
            { value: "positive", label: "Positive" },
            { value: "neutral", label: "Neutral" },
            { value: "negative", label: "Negative" },
          ]}
        />
      )}
      {themes && themes.length > 0 && (
        <Select
          name="theme"
          label="Theme"
          value={current.theme}
          allLabel="All themes"
          options={themes.map((t) => ({ value: t.id, label: t.name }))}
        />
      )}
      {plans && plans.length > 0 && (
        <Select
          name="plan"
          label="Plan"
          value={current.plan}
          allLabel="All plans"
          options={plans.map((p) => ({ value: p, label: p }))}
        />
      )}
      {regions && regions.length > 0 && (
        <Select
          name="region"
          label="Region"
          value={current.region}
          allLabel="All regions"
          options={regions.map((p) => ({ value: p, label: p }))}
        />
      )}
      {channels && channels.length > 0 && (
        <Select
          name="channel"
          label="Channel"
          value={current.channel}
          allLabel="All channels"
          options={channels.map((p) => ({ value: p, label: p }))}
        />
      )}
      {showAnalyzed && (
        <Select
          name="analyzed"
          label="Analysis"
          value={current.analyzed}
          allLabel="All"
          options={[
            { value: "analyzed", label: "Analyzed" },
            { value: "unanalyzed", label: "Unanalyzed" },
          ]}
        />
      )}
      <div className="flex gap-2">
        <button
          type="submit"
          className="rounded-lg bg-[var(--color-brand)] px-4 py-2 text-sm font-medium text-white transition hover:opacity-90"
        >
          Apply
        </button>
        <Link
          href={action}
          className="rounded-lg border border-[var(--color-border)] px-4 py-2 text-sm font-medium text-[var(--color-foreground)] transition hover:bg-slate-50"
        >
          Reset
        </Link>
      </div>
    </form>
  );
}
