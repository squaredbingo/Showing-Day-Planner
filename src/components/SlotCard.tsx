import { formatDateHeading, formatLocalTime12h } from "@/lib/time";
import type { ScoredSlot } from "@/lib/types";
import { ScoreBadge } from "./ScoreBadge";

interface SlotCardProps {
  slot: ScoredSlot;
  todayToronto: string;
  showDate?: boolean;
  rankNumber?: number;
  onBookSlot?: (date: string, startHour: ScoredSlot["startHour"]) => void;
}

export function SlotCard({
  slot,
  todayToronto,
  showDate = false,
  rankNumber,
  onBookSlot,
}: SlotCardProps) {
  if (slot.status === "unavailable") {
    return (
      <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            {showDate && (
              <p className="text-xs font-medium text-slate-500">
                {formatDateHeading(slot.date, todayToronto)}
              </p>
            )}
            <p className="text-sm font-semibold text-slate-800">
              {slot.slotLabel}
            </p>
          </div>
          <ScoreBadge score={null} label={null} />
        </div>
        <p className="mt-1.5 text-sm text-slate-600">
          Forecast unavailable for this time window.
        </p>
      </div>
    );
  }

  const { metrics } = slot;
  const precipSummary =
    metrics.totalSnowfallCm > 0
      ? `${metrics.totalSnowfallCm.toFixed(1)} cm snow`
      : metrics.totalRainMm > 0
        ? `${metrics.totalRainMm.toFixed(1)} mm rain`
        : `${Math.round(metrics.maxRainProbPct)}% rain`;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          {showDate && (
            <p className="text-xs font-medium text-slate-500">
              {formatDateHeading(slot.date, todayToronto)}
            </p>
          )}
          <div className="flex items-center gap-2">
            {rankNumber !== undefined && (
              <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-slate-100 px-1.5 text-xs font-bold text-slate-700">
                #{rankNumber}
              </span>
            )}
            <p className="text-sm font-semibold text-slate-900">
              {slot.slotLabel}
            </p>
          </div>
        </div>
        <ScoreBadge score={slot.score} label={slot.label} />
      </div>

      <p className="mt-2 text-sm font-medium text-slate-800">{slot.reason}</p>

      <dl className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1 border-t border-slate-100 pt-2 text-xs text-slate-600 sm:grid-cols-4">
        <div>
          <dt className="inline text-slate-500">Temp: </dt>
          <dd className="inline font-medium text-slate-800">
            {Math.round(metrics.avgTempC)}°C (feels {Math.round(metrics.avgFeelsLikeC)}°C)
          </dd>
        </div>
        <div>
          <dt className="inline text-slate-500">Precip: </dt>
          <dd className="inline font-medium text-slate-800">{precipSummary}</dd>
        </div>
        <div>
          <dt className="inline text-slate-500">Wind: </dt>
          <dd className="inline font-medium text-slate-800">
            {Math.round(metrics.avgWindSpeedKmh)} km/h (gusts{" "}
            {Math.round(metrics.maxGustKmh)})
          </dd>
        </div>
        <div>
          <dt className="inline text-slate-500">Sunset: </dt>
          <dd className="inline font-medium text-slate-800">
            {formatLocalTime12h(metrics.sunsetTime)}
          </dd>
        </div>
      </dl>

      {onBookSlot && (
        <div className="mt-3 flex justify-end">
          <button
            type="button"
            onClick={() => onBookSlot(slot.date, slot.startHour)}
            className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-900 hover:text-white sm:w-auto"
          >
            Book this slot
          </button>
        </div>
      )}
    </div>
  );
}
