"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { GTA_CITIES } from "@/lib/cities";
import type { CityId } from "@/lib/types";

interface CityPickerProps {
  selectedCityId: CityId;
}

export function CityPicker({ selectedCityId }: CityPickerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleSelectCity(cityId: CityId) {
    if (cityId === selectedCityId) return;
    startTransition(() => {
      router.push(`/?city=${cityId}`);
    });
  }

  return (
    <section
      aria-label="Choose a GTA city"
      className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className="h-4 w-4 text-teal-700"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
            />
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z"
            />
          </svg>
          <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
            Select GTA City
          </span>
        </div>

        {isPending && (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700">
            <span className="h-2 w-2 animate-ping rounded-full bg-teal-500" />
            Updating forecast…
          </span>
        )}
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1 sm:grid sm:grid-cols-3 sm:overflow-visible sm:pb-0">
        {GTA_CITIES.map((city) => {
          const isSelected = city.id === selectedCityId;
          return (
            <button
              key={city.id}
              type="button"
              onClick={() => handleSelectCity(city.id)}
              aria-pressed={isSelected}
              className={`min-h-[44px] shrink-0 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-all active:scale-[0.98] sm:px-3 ${
                isSelected
                  ? "border-slate-900 bg-slate-900 text-white shadow-sm ring-2 ring-slate-900/10"
                  : "border-slate-200 bg-slate-50/70 text-slate-700 hover:border-slate-300 hover:bg-white hover:text-slate-900"
              }`}
            >
              {city.name}
            </button>
          );
        })}
      </div>
    </section>
  );
}
