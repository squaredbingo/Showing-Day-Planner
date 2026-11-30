import type { ForecastLabel } from "@/lib/types";

interface ScoreBadgeProps {
  score: number | null;
  label: ForecastLabel | null;
}

const LABEL_STYLES: Record<ForecastLabel, string> = {
  Great: "bg-emerald-100 text-emerald-900 border-emerald-200",
  Good: "bg-sky-100 text-sky-900 border-sky-200",
  Fair: "bg-amber-100 text-amber-900 border-amber-200",
  Poor: "bg-rose-100 text-rose-900 border-rose-200",
};

export function ScoreBadge({ score, label }: ScoreBadgeProps) {
  if (score === null || label === null) {
    return (
      <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
        Unavailable
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${LABEL_STYLES[label]}`}
    >
      <span>{label}</span>
      <span className="opacity-75">· {score}</span>
    </span>
  );
}
