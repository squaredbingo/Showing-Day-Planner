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

type MobileTab = "forecast" | "book" | "saved";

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
  const [mobileTab, setMobileTab] = useState<MobileTab>("forecast");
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
    setMobileTab("book");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      {turnedBadCount > 0 && (
        <button
          type="button"
          onClick={() => {
            setMobileTab("saved");
            const el = document.getElementById("saved-showings");
            el?.scrollIntoView({ behavior: "smooth", block: "start" });
          }}
          className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-left text-sm font-bold text-rose-900 shadow-xs hover:bg-rose-100"
        >
          <span>
            Alert: {turnedBadCount}{" "}
            {turnedBadCount === 1
              ? "saved showing forecast turned bad"
              : "saved showing forecasts turned bad"}
          </span>
          <span className="shrink-0 text-xs underline">Review →</span>
        </button>
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Forecast column: visible on desktop OR when mobileTab === "forecast" */}
        <div
          className={`space-y-4 sm:space-y-5 lg:col-span-7 ${
            mobileTab === "forecast" ? "block" : "hidden lg:block"
          }`}
        >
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
        </div>

        {/* Booking & Saved column: sticky sidebar on desktop, individual tabs on mobile */}
        <aside className="space-y-5 lg:sticky lg:top-6 lg:col-span-5">
          <div className={mobileTab === "book" ? "block" : "hidden lg:block"}>
            <SaveShowingForm
              todayToronto={todayToronto}
              torontoHour={torontoHour}
              selection={bookingSelection}
              onChangeSelection={setBookingSelection}
            />
          </div>

          <div className={mobileTab === "saved" ? "block" : "hidden lg:block"}>
            <SavedShowingsList
              status={showingsStatus}
              errorMessage={showingsErrorMessage}
              showings={showings}
              todayToronto={todayToronto}
            />
          </div>
        </aside>
      </div>

      {/* Fixed bottom thumb-friendly navigation bar on mobile/tablet (< lg) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-3 py-2 backdrop-blur-md lg:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => {
              setMobileTab("forecast");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            aria-current={mobileTab === "forecast" ? "page" : undefined}
            className={`flex min-h-[46px] flex-col items-center justify-center rounded-xl px-2 py-1.5 text-xs font-bold transition-colors ${
              mobileTab === "forecast"
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <span>Forecast</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMobileTab("book");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            aria-current={mobileTab === "book" ? "page" : undefined}
            className={`flex min-h-[46px] flex-col items-center justify-center rounded-xl px-2 py-1.5 text-xs font-bold transition-colors ${
              mobileTab === "book"
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <span>+ Book Slot</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMobileTab("saved");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            aria-current={mobileTab === "saved" ? "page" : undefined}
            className={`relative flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl px-2 py-1.5 text-xs font-bold transition-colors ${
              mobileTab === "saved"
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <span>Saved ({showings.length})</span>
            {turnedBadCount > 0 && (
              <span
                className="h-2 w-2 rounded-full bg-rose-500"
                aria-label={`${turnedBadCount} turned bad`}
              />
            )}
          </button>
        </div>
      </nav>
    </div>
  );
}
