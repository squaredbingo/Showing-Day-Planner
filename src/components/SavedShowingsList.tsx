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
    <section
      id="saved-showings"
      className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-base font-bold text-slate-900">
          Upcoming Team Showings
        </h2>
        {status === "ok" && (
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">
            {showings.length}
          </span>
        )}
      </div>

      {deleteError && (
        <p
          role="alert"
          className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-900"
        >
          {deleteError}
        </p>
      )}

      {status === "error" ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <p className="flex-1">
            {errorMessage ??
              "Could not load saved showings right now. Please try again."}
          </p>
          <button
            type="button"
            onClick={() => startRetry(() => router.refresh())}
            disabled={isRetrying}
            className="min-h-[44px] rounded-xl border border-amber-300 bg-white px-4 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100 disabled:opacity-60"
          >
            {isRetrying ? "Retrying…" : "Retry"}
          </button>
        </div>
      ) : showings.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center">
          <p className="text-sm font-semibold text-slate-700">
            No upcoming showings yet
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Tap &ldquo;Book this slot&rdquo; on any forecast card or fill out
            the form above.
          </p>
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
                className={`rounded-xl border p-4 transition-colors ${
                  forecastStatus.status === "turned_bad"
                    ? "border-rose-300 bg-rose-50/60"
                    : "border-slate-200 bg-slate-50/50"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="break-words text-sm font-bold text-slate-900">
                      {showing.address}
                    </p>
                    <p className="mt-0.5 text-xs font-medium text-slate-600">
                      {city.name} ·{" "}
                      {formatDateHeading(showing.showingDate, todayToronto)} ·{" "}
                      {slot.shortLabel}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Agent:{" "}
                      <span className="font-semibold text-slate-800">
                        {showing.agentName}
                      </span>
                    </p>
                  </div>

                  {isConfirming ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleDelete(showing.id)}
                        disabled={isDeleting}
                        className="min-h-[44px] rounded-xl bg-rose-700 px-3 py-2 text-xs font-bold text-white hover:bg-rose-800 disabled:opacity-50"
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
                      className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900"
                    >
                      Remove
                    </button>
                  )}
                </div>

                {/* Status alert */}
                {forecastStatus.status === "turned_bad" && (
                  <div
                    role="alert"
                    className="mt-3 rounded-lg border border-rose-200 bg-rose-100 px-3 py-2 text-xs font-bold text-rose-900"
                  >
                    Forecast turned bad · {forecastStatus.message}
                  </div>
                )}
                {forecastStatus.status === "booked_poor" && (
                  <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">
                    Booked during poor forecast
                  </div>
                )}
                {forecastStatus.status === "unavailable" && (
                  <div className="mt-3 rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-xs font-medium text-slate-700">
                    Current forecast unavailable (cannot compare yet)
                  </div>
                )}

                {/* At Booking vs Current comparison */}
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div className="rounded-lg border border-slate-200/80 bg-white p-2.5">
                    <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      At Booking
                    </p>
                    <ScoreBadge
                      score={showing.bookedScore}
                      label={showing.bookedLabel}
                    />
                    <p className="mt-1.5 text-xs text-slate-600">
                      {showing.bookedReason}
                    </p>
                  </div>

                  <div className="rounded-lg border border-slate-200/80 bg-white p-2.5">
                    <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Current Forecast
                    </p>
                    {currentSlot && currentSlot.status === "available" ? (
                      <>
                        <ScoreBadge
                          score={currentSlot.score}
                          label={currentSlot.label}
                        />
                        <p className="mt-1.5 text-xs text-slate-600">
                          {currentSlot.reason}
                        </p>
                      </>
                    ) : (
                      <>
                        <ScoreBadge score={null} label={null} />
                        <p className="mt-1.5 text-xs text-slate-500">
                          Forecast unavailable
                        </p>
                      </>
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
