"use client";

import { useState } from "react";
import type {
  AvailableScoredSlot,
  City,
  DayForecast,
  EnrichedSavedShowing,
  SlotStartHour,
} from "@/lib/types";
import { CityPicker } from "./CityPicker";
import { ForecastView } from "./ForecastView";
import { SavedShowingsList } from "./SavedShowingsList";
import {
  type BookingSelection,
  getInitialBookingSelection,
  SaveShowingForm,
} from "./SaveShowingForm";

interface PlannerDashboardProps {
  city: City;
  todayToronto: string;
  torontoHour: number;
  weatherStatus: "fresh" | "stale" | "error";
  fetchedAt: string | null;
  cacheWarning: string | null;
  weatherErrorMessage: string | null;
  days: DayForecast[];
  rankedSlots: AvailableScoredSlot[];
  bestSlot: AvailableScoredSlot | null;
  showingsStatus: "ok" | "error";
  showingsErrorMessage: string | null;
  showings: EnrichedSavedShowing[];
}

export function PlannerDashboard({
  city,
  todayToronto,
  torontoHour,
  weatherStatus,
  fetchedAt,
  cacheWarning,
  weatherErrorMessage,
  days,
  rankedSlots,
  bestSlot,
  showingsStatus,
  showingsErrorMessage,
  showings,
}: PlannerDashboardProps) {
  const [bookingSelection, setBookingSelection] = useState<BookingSelection>(
    () => getInitialBookingSelection(city.id, todayToronto, torontoHour)
  );

  const turnedBadCount = showings.filter(
    (s) => s.forecastStatus.status === "turned_bad"
  ).length;

  function handleBookSlot(date: string, startHour: SlotStartHour) {
    setBookingSelection({
      city: city.id,
      date,
      startHour,
    });
    const el = document.getElementById("save-showing-form");
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div className="space-y-6">
      <nav
        aria-label="Quick section jump"
        className="flex flex-wrap items-center gap-2 text-xs font-semibold"
      >
        <a
          href="#save-showing-form"
          className="inline-flex min-h-[44px] items-center rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-slate-700 hover:bg-slate-100"
        >
          + Save Showing
        </a>
        <a
          href="#saved-showings"
          className="inline-flex min-h-[44px] items-center rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-slate-700 hover:bg-slate-100"
        >
          Saved Showings ({showings.length})
        </a>
        <span className="ml-auto text-xs font-normal text-slate-500">
          All times Toronto (ET)
        </span>
      </nav>

      {turnedBadCount > 0 && (
        <a
          href="#saved-showings"
          className="flex min-h-[44px] items-center justify-between gap-3 rounded-xl border border-rose-300 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-900 hover:bg-rose-100"
        >
          <span>
            {turnedBadCount}{" "}
            {turnedBadCount === 1
              ? "saved showing forecast turned bad"
              : "saved showing forecasts turned bad"}
          </span>
          <span className="text-xs underline">View ↓</span>
        </a>
      )}

      <CityPicker selectedCityId={city.id} />

      <ForecastView
        city={city}
        todayToronto={todayToronto}
        status={weatherStatus}
        fetchedAt={fetchedAt}
        cacheWarning={cacheWarning}
        errorMessage={weatherErrorMessage}
        days={days}
        rankedSlots={rankedSlots}
        bestSlot={bestSlot}
        onBookSlot={handleBookSlot}
      />

      <SaveShowingForm
        todayToronto={todayToronto}
        torontoHour={torontoHour}
        selection={bookingSelection}
        onChangeSelection={setBookingSelection}
      />

      <SavedShowingsList
        status={showingsStatus}
        errorMessage={showingsErrorMessage}
        showings={showings}
        todayToronto={todayToronto}
      />
    </div>
  );
}
