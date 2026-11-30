"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  formatDateHeading,
  formatLocalTime12h,
  formatUtcTimestampInToronto,
} from "@/lib/time";
import type {
  AvailableScoredSlot,
  City,
  DayForecast,
  ScoredSlot,
} from "@/lib/types";
import { ScoreBadge } from "./ScoreBadge";
import { SlotCard } from "./SlotCard";

interface ForecastViewProps {
  city: City;
  todayToronto: string;
  status: "fresh" | "stale" | "error";
  fetchedAt: string | null;
  cacheWarning: string | null;
  errorMessage: string | null;
  days: DayForecast[];
  rankedSlots: AvailableScoredSlot[];
  bestSlot: AvailableScoredSlot | null;
  onBookSlot?: (date: string, startHour: ScoredSlot["startHour"]) => void;
}

function sortDaySlotsBestFirst(slots: ScoredSlot[]): ScoredSlot[] {
  return [...slots].sort((a, b) => {
    if (a.status === "unavailable" && b.status === "unavailable") {
      return a.startHour - b.startHour;
    }
    if (a.status === "unavailable") return 1;
    if (b.status === "unavailable") return -1;
    if (b.score !== a.score) return b.score - a.score;
    return a.startHour - b.startHour;
  });
}

export function ForecastView({
  city,
  todayToronto,
  status,
  fetchedAt,
  cacheWarning,
  errorMessage,
  days,
  rankedSlots,
  bestSlot,
  onBookSlot,
}: ForecastViewProps) {
  const router = useRouter();
  const [viewMode, setViewMode] = useState<"by_day" | "ranked">("by_day");
  const [isRefreshing, startRefresh] = useTransition();

  function handleRefresh() {
    startRefresh(() => {
      router.refresh();
    });
  }

  if (status === "error") {
    return (
      <section className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-center">
        <h2 className="text-base font-semibold text-rose-900">
          Weather forecast unavailable for {city.name}
        </h2>
        <p className="mt-1 text-sm text-rose-800">
          {errorMessage ??
            "We could not load the forecast right now. Please try again."}
        </p>
        <button
          type="button"
          onClick={handleRefresh}
          disabled={isRefreshing}
          className="mt-4 min-h-[44px] rounded-xl bg-rose-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-800 disabled:opacity-60"
        >
          {isRefreshing ? "Retrying…" : "Retry"}
        </button>
      </section>
    );
  }

  return (
    <div className="space-y-5">
      {status === "stale" && fetchedAt && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          <div>
            <p className="font-semibold">
              Last updated {formatUtcTimestampInToronto(fetchedAt)}
            </p>
            <p className="text-xs text-amber-800">
              {cacheWarning ?? "Showing cached weather data."}
            </p>
          </div>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="min-h-[44px] rounded-lg border border-amber-300 bg-white px-3.5 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-60"
          >
            {isRefreshing ? "Refreshing…" : "Refresh"}
          </button>
        </div>
      )}

      {/* Best time this week hero card */}
      <section className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wide text-emerald-800">
            Best Time This Week · {city.name}
          </span>
          {bestSlot && (
            <ScoreBadge score={bestSlot.score} label={bestSlot.label} />
          )}
        </div>

        {bestSlot ? (
          <div className="mt-2">
            <p className="text-lg font-bold text-slate-900">
              {formatDateHeading(bestSlot.date, todayToronto)} ·{" "}
              {bestSlot.slotLabel}
            </p>
            <p className="mt-1 text-sm font-medium text-slate-700">
              {bestSlot.reason}
            </p>
            <p className="mt-2 text-xs text-slate-600">
              Temp {Math.round(bestSlot.metrics.avgTempC)}°C (feels{" "}
              {Math.round(bestSlot.metrics.avgFeelsLikeC)}°C) · Rain chance{" "}
              {Math.round(bestSlot.metrics.maxRainProbPct)}% · Sunset{" "}
              {formatLocalTime12h(bestSlot.metrics.sunsetTime)}
            </p>
          </div>
        ) : (
          <p className="mt-2 text-sm text-slate-700">
            No upcoming scored time slots are available right now.
          </p>
        )}
      </section>

      {/* View switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-bold text-slate-900">
          7-Day Showing Forecast
        </h2>
        <div
          role="tablist"
          aria-label="Forecast layout"
          className="inline-flex rounded-xl border border-slate-200 bg-white p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === "by_day"}
            onClick={() => setViewMode("by_day")}
            className={`min-h-[44px] rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              viewMode === "by_day"
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            By Day
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === "ranked"}
            onClick={() => setViewMode("ranked")}
            className={`min-h-[44px] rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              viewMode === "ranked"
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Best to Worst
          </button>
        </div>
      </div>

      {viewMode === "ranked" ? (
        <section className="space-y-2.5">
          {rankedSlots.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600">
              No upcoming available slots to rank right now.
            </div>
          ) : (
            rankedSlots.map((slot, idx) => (
              <SlotCard
                key={`${slot.date}-${slot.startHour}`}
                slot={slot}
                todayToronto={todayToronto}
                showDate
                rankNumber={idx + 1}
                onBookSlot={onBookSlot}
              />
            ))
          )}
        </section>
      ) : (
        <section className="space-y-4">
          {days.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600">
              No forecast days are currently available.
            </div>
          ) : (
            days.map((day) => {
            const sortedSlots = sortDaySlotsBestFirst(day.slots);
            return (
              <article
                key={day.date}
                className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4"
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-900">
                    {formatDateHeading(day.date, todayToronto)}
                  </h3>
                  <div className="text-xs text-slate-600">
                    {day.sunrise && (
                      <span>Sunrise {formatLocalTime12h(day.sunrise)}</span>
                    )}
                    {day.sunrise && day.sunset && <span> · </span>}
                    {day.sunset && (
                      <span>Sunset {formatLocalTime12h(day.sunset)}</span>
                    )}
                  </div>
                </div>

                {sortedSlots.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-200 bg-white p-3 text-sm text-slate-600">
                    All showing slots for today have already started.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {sortedSlots.map((slot) => (
                      <SlotCard
                        key={`${slot.date}-${slot.startHour}`}
                        slot={slot}
                        todayToronto={todayToronto}
                        onBookSlot={onBookSlot}
                      />
                    ))}
                  </div>
                )}
              </article>
            );
          })
          )}
        </section>
      )}

      {fetchedAt && status === "fresh" && (
        <p className="text-center text-xs text-slate-500">
          All times in Toronto (ET) · Updated{" "}
          {formatUtcTimestampInToronto(fetchedAt)}
        </p>
      )}
    </div>
  );
}
