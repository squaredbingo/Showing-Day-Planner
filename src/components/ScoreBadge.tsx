import type { ForecastLabel } from "@/lib/types";

interface ScoreBadgeProps {
  score: number | null;
  label: ForecastLabel | null;
  size?: "sm" | "md";
}

const LABEL_STYLES: Record<
  ForecastLabel,
  { badge: string; dot: string }
> = {
  Great: {
    badge: "bg-emerald-50 text-emerald-900 border-emerald-200 ring-emerald-500/20",
    dot: "bg-emerald-500",
  },
  Good: {
    badge: "bg-sky-50 text-sky-900 border-sky-200 ring-sky-500/20",
    dot: "bg-sky-500",
  },
  Fair: {
    badge: "bg-amber-50 text-amber-900 border-amber-200 ring-amber-500/20",
    dot: "bg-amber-500",
  },
  Poor: {
    badge: "bg-rose-50 text-rose-900 border-rose-200 ring-rose-500/20",
    dot: "bg-rose-500",
  },
};

export function ScoreBadge({ score, label, size = "sm" }: ScoreBadgeProps) {
  if (score === null || label === null) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
        <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
        Unavailable
      </span>
    );
  }

  const style = LABEL_STYLES[label];
  const padding = size === "md" ? "px-3 py-1.5 text-xs" : "px-2.5 py-1 text-xs";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-semibold ring-1 ${padding} ${style.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      <span>{label}</span>
      <span className="font-bold">{score}/100</span>
    </span>
  );
}
