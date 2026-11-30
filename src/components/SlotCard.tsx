import { formatDateHeading, formatLocalTime12h } from "@/lib/time";
import type { ForecastLabel, ScoredSlot } from "@/lib/types";
import { ScoreBadge } from "./ScoreBadge";

interface SlotCardProps {
  slot: ScoredSlot;
  todayToronto: string;
  showDate?: boolean;
  rankNumber?: number;
  onBookSlot?: (date: string, startHour: ScoredSlot["startHour"]) => void;
}

const ACCENT_BORDER: Record<ForecastLabel, string> = {
  Great: "border-t-emerald-500",
  Good: "border-t-sky-500",
  Fair: "border-t-amber-500",
  Poor: "border-t-rose-500",
};

const SCORE_BAR: Record<ForecastLabel, string> = {
  Great: "bg-emerald-500",
  Good: "bg-sky-500",
  Fair: "bg-amber-500",
  Poor: "bg-rose-500",
};

export function SlotCard({
  slot,
  todayToronto,
  showDate = false,
  rankNumber,
  onBookSlot,
}: SlotCardProps) {
  if (slot.status === "unavailable") {
    return (
      <div className="flex flex-col justify-between rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              {showDate && (
                <p className="text-xs font-medium text-slate-500">
                  {formatDateHeading(slot.date, todayToronto)}
                </p>
              )}
              <p className="text-sm font-bold text-slate-800">
                {slot.slotLabel}
              </p>
            </div>
            <ScoreBadge score={null} label={null} />
          </div>
          <p className="mt-2 text-xs text-slate-600">
            Forecast unavailable for this time window.
          </p>
        </div>
      </div>
    );
  }

  const { metrics } = slot;
  const precipSummary =
    metrics.totalSnowfallCm > 0
      ? `${metrics.totalSnowfallCm.toFixed(1)} cm snow`
      : metrics.totalRainMm > 0
        ? `${metrics.totalRainMm.toFixed(1)} mm rain`
        : `${Math.round(metrics.maxRainProbPct)}% chance`;

  return (
    <div
      className={`flex flex-col justify-between rounded-xl border border-slate-200 border-t-4 bg-white p-4 shadow-xs transition-shadow hover:shadow-sm ${ACCENT_BORDER[slot.label]}`}
    >
      <div>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            {showDate && (
              <p className="text-xs font-semibold text-teal-800">
                {formatDateHeading(slot.date, todayToronto)}
              </p>
            )}
            <div className="flex items-center gap-2">
              {rankNumber !== undefined && (
                <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-md bg-slate-900 px-1.5 text-xs font-bold text-white">
                  #{rankNumber}
                </span>
              )}
              <p className="text-sm font-bold text-slate-900">
                {slot.slotLabel}
              </p>
            </div>
          </div>
          <ScoreBadge score={slot.score} label={slot.label} />
        </div>

        {/* Score bar */}
        <div
          className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100"
          aria-hidden="true"
        >
          <div
            className={`h-full rounded-full transition-all ${SCORE_BAR[slot.label]}`}
            style={{ width: `${slot.score}%` }}
          />
        </div>

        <p className="mt-2.5 text-sm font-semibold text-slate-800">
          {slot.reason}
        </p>

        <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-lg bg-slate-50 px-2.5 py-1.5">
            <dt className="text-[11px] text-slate-500">Feels / Temp</dt>
            <dd className="font-semibold text-slate-800">
              {Math.round(metrics.avgFeelsLikeC)}°C ·{" "}
              {Math.round(metrics.avgTempC)}°C
            </dd>
          </div>
          <div className="rounded-lg bg-slate-50 px-2.5 py-1.5">
            <dt className="text-[11px] text-slate-500">Precipitation</dt>
            <dd className="font-semibold text-slate-800">{precipSummary}</dd>
          </div>
          <div className="rounded-lg bg-slate-50 px-2.5 py-1.5">
            <dt className="text-[11px] text-slate-500">Wind / Gusts</dt>
            <dd className="font-semibold text-slate-800">
              {Math.round(metrics.avgWindSpeedKmh)} /{" "}
              {Math.round(metrics.maxGustKmh)} km/h
            </dd>
          </div>
          <div className="rounded-lg bg-slate-50 px-2.5 py-1.5">
            <dt className="text-[11px] text-slate-500">Sunset</dt>
            <dd className="font-semibold text-slate-800">
              {formatLocalTime12h(metrics.sunsetTime)}
            </dd>
          </div>
        </dl>
      </div>

      {onBookSlot && (
        <button
          type="button"
          onClick={() => onBookSlot(slot.date, slot.startHour)}
          className="mt-3 min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-800 transition-colors hover:border-slate-900 hover:bg-slate-900 hover:text-white"
        >
          Book this slot
        </button>
      )}
    </div>
  );
}
