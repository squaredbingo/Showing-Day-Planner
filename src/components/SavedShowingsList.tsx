"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { getCityById } from "@/lib/cities";
import { getSlotByStartHour } from "@/lib/slots";
import { formatDateHeading } from "@/lib/time";
import type { EnrichedSavedShowing } from "@/lib/types";
import { ScoreBadge } from "./ScoreBadge";

interface SavedShowingsListProps {
  status: "ok" | "error";
  errorMessage: string | null;
  showings: EnrichedSavedShowing[];
  todayToronto: string;
}

export function SavedShowingsList({
  status,
  errorMessage,
  showings,
  todayToronto,
}: SavedShowingsListProps) {
  const router = useRouter();
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isRetrying, startRetry] = useTransition();

  async function handleDelete(id: string) {
    setDeletingId(id);
    setDeleteError(null);
    try {
      const response = await fetch(`/api/showings/${id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const data = (await response.json()) as { error?: string };
        setDeleteError(data.error ?? "Could not remove showing.");
        return;
      }
      setConfirmingId(null);
      router.refresh();
    } catch {
      setDeleteError("Network error while removing showing.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section id="saved-showings" className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-slate-900">
          Upcoming Saved Showings
        </h2>
        {status === "ok" && showings.length > 0 && (
          <span className="text-xs font-medium text-slate-500">
            {showings.length} scheduled
          </span>
        )}
      </div>

      {deleteError && (
        <p
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-900"
        >
          {deleteError}
        </p>
      )}

      {status === "error" ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <p className="flex-1">
            {errorMessage ??
              "Could not load saved showings right now. Please try again."}
          </p>
          <button
            type="button"
            onClick={() => startRetry(() => router.refresh())}
            disabled={isRetrying}
            className="min-h-[44px] rounded-xl border border-amber-300 bg-white px-4 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-60"
          >
            {isRetrying ? "Retrying…" : "Retry"}
          </button>
        </div>
      ) : showings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-5 text-center text-sm text-slate-600">
          No upcoming showings saved yet. Pick a slot above or use the form to
          add one for your team.
        </div>
      ) : (
        <div className="space-y-3">
          {showings.map((showing) => {
            const city = getCityById(showing.city);
            const slot = getSlotByStartHour(showing.startHour);
            const { forecastStatus, currentSlot } = showing;
            const isConfirming = confirmingId === showing.id;
            const isDeleting = deletingId === showing.id;

            return (
              <article
                key={showing.id}
                className={`rounded-2xl border p-4 shadow-xs ${
                  forecastStatus.status === "turned_bad"
                    ? "border-rose-300 bg-rose-50/70"
                    : "border-slate-200 bg-white"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="break-words text-sm font-bold text-slate-900">
                      {showing.address}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600">
                      {city.name} ·{" "}
                      {formatDateHeading(showing.showingDate, todayToronto)} ·{" "}
                      {slot.label}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600">
                      Agent:{" "}
                      <span className="font-semibold text-slate-800">
                        {showing.agentName}
                      </span>
                    </p>
                  </div>

                  {isConfirming ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleDelete(showing.id)}
                        disabled={isDeleting}
                        className="min-h-[44px] rounded-xl bg-rose-700 px-3 py-2 text-xs font-semibold text-white hover:bg-rose-800 disabled:opacity-50"
                      >
                        {isDeleting ? "Removing…" : "Confirm"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmingId(null)}
                        disabled={isDeleting}
                        className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmingId(showing.id)}
                      className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      Remove
                    </button>
                  )}
                </div>

                {/* Status banner */}
                <div className="mt-3">
                  {forecastStatus.status === "turned_bad" && (
                    <div
                      role="alert"
                      className="rounded-xl border border-rose-200 bg-rose-100 px-3 py-2 text-xs font-semibold text-rose-900"
                    >
                      Forecast turned bad ({forecastStatus.message})
                    </div>
                  )}
                  {forecastStatus.status === "booked_poor" && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">
                      Booked during poor forecast
                    </div>
                  )}
                  {forecastStatus.status === "unavailable" && (
                    <div className="rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-xs font-medium text-slate-700">
                      Current forecast unavailable (cannot compare yet)
                    </div>
                  )}
                </div>

                {/* Booked vs Current comparison */}
                <div className="mt-3 grid grid-cols-1 gap-2.5 border-t border-slate-100 pt-3 sm:grid-cols-2">
                  <div>
                    <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      At Booking
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <ScoreBadge
                        score={showing.bookedScore}
                        label={showing.bookedLabel}
                      />
                      <span className="text-xs text-slate-700">
                        {showing.bookedReason}
                      </span>
                    </div>
                  </div>

                  <div>
                    <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Current Forecast
                    </p>
                    {currentSlot && currentSlot.status === "available" ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <ScoreBadge
                          score={currentSlot.score}
                          label={currentSlot.label}
                        />
                        <span className="text-xs text-slate-700">
                          {currentSlot.reason}
                        </span>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        <ScoreBadge score={null} label={null} />
                        <span className="text-xs text-slate-600">
                          Forecast unavailable
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
