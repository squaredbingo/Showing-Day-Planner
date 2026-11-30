"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { GTA_CITIES } from "@/lib/cities";
import { SHOWING_SLOTS } from "@/lib/slots";
import {
  addDaysToDate,
  formatDateHeading,
  isSlotStarted,
  type TorontoNow,
} from "@/lib/time";
import type { CityId, SlotStartHour } from "@/lib/types";

export interface BookingSelection {
  city: CityId;
  date: string;
  startHour: SlotStartHour;
}

export function getInitialBookingSelection(
  defaultCityId: CityId,
  todayToronto: string,
  torontoHour: number
): BookingSelection {
  const torontoNow: TorontoNow = {
    date: todayToronto,
    hour: torontoHour,
    minute: 0,
  };

  for (let i = 0; i < 7; i++) {
    const date = addDaysToDate(todayToronto, i);
    const openSlot = SHOWING_SLOTS.find(
      (s) => !isSlotStarted(date, s.startHour, torontoNow)
    );
    if (openSlot) {
      return {
        city: defaultCityId,
        date,
        startHour: openSlot.startHour,
      };
    }
  }

  return {
    city: defaultCityId,
    date: todayToronto,
    startHour: 10,
  };
}

interface SaveShowingFormProps {
  todayToronto: string;
  torontoHour: number;
  selection: BookingSelection;
  onChangeSelection: (next: BookingSelection) => void;
}

export function SaveShowingForm({
  todayToronto,
  torontoHour,
  selection,
  onChangeSelection,
}: SaveShowingFormProps) {
  const router = useRouter();
  const [address, setAddress] = useState("");
  const [agentName, setAgentName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const torontoNow: TorontoNow = {
    date: todayToronto,
    hour: torontoHour,
    minute: 0,
  };

  const dateOptions = Array.from({ length: 7 }, (_, i) => {
    const date = addDaysToDate(todayToronto, i);
    return {
      date,
      label: formatDateHeading(date, todayToronto),
    };
  });

  const availableSlotsForDate = SHOWING_SLOTS.filter(
    (s) => !isSlotStarted(selection.date, s.startHour, torontoNow)
  );

  function handleDateChange(nextDate: string) {
    const nextSlots = SHOWING_SLOTS.filter(
      (s) => !isSlotStarted(nextDate, s.startHour, torontoNow)
    );
    const nextHour =
      nextSlots.length > 0 &&
      !nextSlots.some((s) => s.startHour === selection.startHour)
        ? nextSlots[0].startHour
        : selection.startHour;

    onChangeSelection({
      ...selection,
      date: nextDate,
      startHour: nextHour,
    });
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (address.trim().length < 3) {
      setErrorMessage("Please enter a property address (at least 3 characters).");
      return;
    }
    if (agentName.trim().length < 2) {
      setErrorMessage("Please enter the agent's name (at least 2 characters).");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/showings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          city: selection.city,
          address: address.trim(),
          date: selection.date,
          startHour: selection.startHour,
          agentName: agentName.trim(),
        }),
      });

      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setErrorMessage(
          data.error ?? "Could not save that showing. Please try again."
        );
        return;
      }

      setAddress("");
      setSuccessMessage("Showing saved with the current forecast snapshot.");
      router.refresh();
    } catch {
      setErrorMessage(
        "Network error while saving your showing. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section
      id="save-showing-form"
      className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm"
    >
      <div className="flex items-center gap-2.5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className="h-4 w-4"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5"
            />
          </svg>
        </div>
        <div>
          <h2 className="text-base font-bold text-slate-900">Save a Showing</h2>
          <p className="text-xs text-slate-500">
            Captures the live score so your team gets alerted if weather turns
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-4 space-y-3" noValidate>
        <div>
          <label
            htmlFor="showing-address"
            className="mb-1 block text-xs font-semibold text-slate-700"
          >
            Property Address
          </label>
          <input
            id="showing-address"
            type="text"
            autoComplete="street-address"
            value={address}
            onChange={(e) => {
              setAddress(e.target.value);
              if (successMessage) setSuccessMessage(null);
              if (errorMessage) setErrorMessage(null);
            }}
            placeholder="e.g. 42 Queen St W"
            maxLength={160}
            required
            className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3 py-2 text-base text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none sm:text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="showing-agent"
            className="mb-1 block text-xs font-semibold text-slate-700"
          >
            Agent Name
          </label>
          <input
            id="showing-agent"
            type="text"
            autoComplete="name"
            value={agentName}
            onChange={(e) => {
              setAgentName(e.target.value);
              if (successMessage) setSuccessMessage(null);
              if (errorMessage) setErrorMessage(null);
            }}
            placeholder="e.g. Jordan Lee"
            maxLength={80}
            required
            className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3 py-2 text-base text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none sm:text-sm"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="showing-city"
              className="mb-1 block text-xs font-semibold text-slate-700"
            >
              City
            </label>
            <select
              id="showing-city"
              value={selection.city}
              onChange={(e) =>
                onChangeSelection({
                  ...selection,
                  city: e.target.value as CityId,
                })
              }
              className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3 py-2 text-base text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none sm:text-sm"
            >
              {GTA_CITIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="showing-date"
              className="mb-1 block text-xs font-semibold text-slate-700"
            >
              Date (Toronto)
            </label>
            <select
              id="showing-date"
              value={selection.date}
              onChange={(e) => handleDateChange(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3 py-2 text-base text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none sm:text-sm"
            >
              {dateOptions.map((opt) => (
                <option key={opt.date} value={opt.date}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="showing-slot"
            className="mb-1 block text-xs font-semibold text-slate-700"
          >
            Time Slot
          </label>
          <select
            id="showing-slot"
            value={selection.startHour}
            onChange={(e) =>
              onChangeSelection({
                ...selection,
                startHour: Number(e.target.value) as SlotStartHour,
              })
            }
            disabled={availableSlotsForDate.length === 0}
            className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3 py-2 text-base text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none disabled:bg-slate-100 sm:text-sm"
          >
            {availableSlotsForDate.length === 0 ? (
              <option value={selection.startHour}>No slots left today</option>
            ) : (
              availableSlotsForDate.map((s) => (
                <option key={s.startHour} value={s.startHour}>
                  {s.label}
                </option>
              ))
            )}
          </select>
        </div>

        {errorMessage && (
          <p
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-900"
          >
            {errorMessage}
          </p>
        )}

        {successMessage && (
          <p
            role="status"
            className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-900"
          >
            {successMessage}
          </p>
        )}

        <button
          type="submit"
          disabled={isSubmitting || availableSlotsForDate.length === 0}
          className="min-h-[44px] w-full rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-slate-800 disabled:opacity-50"
        >
          {isSubmitting ? "Saving showing…" : "Save Showing"}
        </button>
      </form>
    </section>
  );
}
