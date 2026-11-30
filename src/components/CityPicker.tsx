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
    <section aria-label="Choose a GTA city" className="mb-5">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Select City
        </span>
        {isPending && (
          <span className="text-xs font-medium text-sky-700">
            Loading forecast…
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {GTA_CITIES.map((city) => {
          const isSelected = city.id === selectedCityId;
          return (
            <button
              key={city.id}
              type="button"
              onClick={() => handleSelectCity(city.id)}
              aria-pressed={isSelected}
              className={`min-h-[44px] rounded-xl border px-3 py-2.5 text-sm font-semibold transition-colors ${
                isSelected
                  ? "border-slate-900 bg-slate-900 text-white shadow-sm"
                  : "border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-100"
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
