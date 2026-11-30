"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { pickBestSlot } from "@/lib/scoring";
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
  const [selectedDay, setSelectedDay] = useState<string>("all");
  const [isRefreshing, startRefresh] = useTransition();

  function handleRefresh() {
    startRefresh(() => {
      router.refresh();
    });
  }

  if (status === "error") {
    return (
      <section className="rounded-2xl border border-rose-200 bg-white p-6 text-center shadow-sm">
        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-rose-100 text-rose-700">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className="h-5 w-5"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z"
            />
          </svg>
        </div>
        <h2 className="text-base font-bold text-slate-900">
          Weather forecast unavailable for {city.name}
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          {errorMessage ??
            "We could not load the forecast right now. Please try again."}
        </p>
        <button
          type="button"
          onClick={handleRefresh}
          disabled={isRefreshing}
          className="mt-4 min-h-[44px] rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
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
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950 shadow-xs"
        >
          <div>
            <p className="font-bold">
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
            className="min-h-[44px] rounded-xl border border-amber-300 bg-white px-4 py-2 text-xs font-bold text-amber-950 hover:bg-amber-100 disabled:opacity-60"
          >
            {isRefreshing ? "Refreshing…" : "Refresh"}
          </button>
        </div>
      )}

      {/* Best time this week hero spotlight */}
      <section className="relative overflow-hidden rounded-2xl border border-emerald-800/30 bg-gradient-to-br from-emerald-950 via-teal-900 to-slate-900 p-5 text-white shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-200 ring-1 ring-emerald-400/30">
            Best Time This Week · {city.name}
          </span>
          {bestSlot && (
            <ScoreBadge
              score={bestSlot.score}
              label={bestSlot.label}
              size="md"
            />
          )}
        </div>

        {bestSlot ? (
          <div className="mt-3.5">
            <p className="text-xl font-bold tracking-tight sm:text-2xl">
              {formatDateHeading(bestSlot.date, todayToronto)}
            </p>
            <p className="text-base font-semibold text-emerald-200">
              {bestSlot.slotLabel}
            </p>
            <p className="mt-2 text-sm text-slate-100">{bestSlot.reason}</p>

            <div className="mt-4 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
              <div className="rounded-xl bg-white/10 px-3 py-2 backdrop-blur-xs">
                <p className="text-[11px] text-slate-300">Temp (Feels)</p>
                <p className="font-bold text-white">
                  {Math.round(bestSlot.metrics.avgTempC)}°C (
                  {Math.round(bestSlot.metrics.avgFeelsLikeC)}°C)
                </p>
              </div>
              <div className="rounded-xl bg-white/10 px-3 py-2 backdrop-blur-xs">
                <p className="text-[11px] text-slate-300">Rain Chance</p>
                <p className="font-bold text-white">
                  {Math.round(bestSlot.metrics.maxRainProbPct)}%
                </p>
              </div>
              <div className="rounded-xl bg-white/10 px-3 py-2 backdrop-blur-xs">
                <p className="text-[11px] text-slate-300">Max Gusts</p>
                <p className="font-bold text-white">
                  {Math.round(bestSlot.metrics.maxGustKmh)} km/h
                </p>
              </div>
              <div className="rounded-xl bg-white/10 px-3 py-2 backdrop-blur-xs">
                <p className="text-[11px] text-slate-300">Sunset</p>
                <p className="font-bold text-white">
                  {formatLocalTime12h(bestSlot.metrics.sunsetTime)}
                </p>
              </div>
            </div>

            {onBookSlot && (
              <div className="mt-4">
                <button
                  type="button"
                  onClick={() => onBookSlot(bestSlot.date, bestSlot.startHour)}
                  className="min-h-[44px] w-full rounded-xl bg-emerald-400 px-4 py-2.5 text-sm font-bold text-slate-950 transition-colors hover:bg-emerald-300 sm:w-auto"
                >
                  Book Best Slot
                </button>
              </div>
            )}
          </div>
        ) : (
          <p className="mt-3 text-sm text-slate-200">
            No upcoming scored time slots are available right now.
          </p>
        )}
      </section>

      {/* View switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            7-Day Showing Forecast
          </h2>
          <p className="text-xs text-slate-500">
            Slots ranked best to worst using GTA showing conditions
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Forecast layout"
          className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === "by_day"}
            onClick={() => setViewMode("by_day")}
            className={`min-h-[44px] rounded-lg px-3.5 py-2 text-xs font-bold transition-colors ${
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
            className={`min-h-[44px] rounded-lg px-3.5 py-2 text-xs font-bold transition-colors ${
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
        <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {rankedSlots.length === 0 ? (
            <div className="col-span-full rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-600">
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
          {days.length > 1 && (
            <div
              aria-label="Filter by day"
              className="flex gap-2 overflow-x-auto pb-1"
            >
              <button
                type="button"
                onClick={() => setSelectedDay("all")}
                className={`min-h-[44px] shrink-0 rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors ${
                  selectedDay === "all"
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                All 7 Days
              </button>
              {days.map((day) => (
                <button
                  key={day.date}
                  type="button"
                  onClick={() => setSelectedDay(day.date)}
                  className={`min-h-[44px] shrink-0 rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors ${
                    selectedDay === day.date
                      ? "border-slate-900 bg-slate-900 text-white"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {formatDateHeading(day.date, todayToronto)}
                </button>
              ))}
            </div>
          )}

          {days.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-600">
              No forecast days are currently available.
            </div>
          ) : (
            days
              .filter((day) => selectedDay === "all" || day.date === selectedDay)
              .map((day) => {
              const sortedSlots = sortDaySlotsBestFirst(day.slots);
              const dayBest = pickBestSlot(day.slots);
              return (
                <article
                  key={day.date}
                  className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm"
                >
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        {formatDateHeading(day.date, todayToronto)}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {day.sunrise && (
                          <span>
                            Sunrise {formatLocalTime12h(day.sunrise)}
                          </span>
                        )}
                        {day.sunrise && day.sunset && <span> · </span>}
                        {day.sunset && (
                          <span>Sunset {formatLocalTime12h(day.sunset)}</span>
                        )}
                      </p>
                    </div>

                    {dayBest && (
                      <div className="flex items-center gap-1.5 text-xs text-slate-500">
                        <span className="hidden sm:inline">Top slot:</span>
                        <ScoreBadge
                          score={dayBest.score}
                          label={dayBest.label}
                        />
                      </div>
                    )}
                  </div>

                  {sortedSlots.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-3.5 text-sm text-slate-600">
                      All showing slots for today have already started.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
          All times in Toronto (ET) · Forecast updated{" "}
          {formatUtcTimestampInToronto(fetchedAt)}
        </p>
      )}
    </div>
  );
}
