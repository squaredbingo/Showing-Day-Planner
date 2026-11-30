import { PlannerDashboard } from "@/components/PlannerDashboard";
import { getCityById } from "@/lib/cities";
import {
  pickBestSlot,
  rankAvailableSlots,
  scoreForecastDays,
  scoreSlot,
} from "@/lib/scoring";
import { listShowingsFromDate } from "@/lib/showingsServer";
import { evaluateShowingForecastStatus } from "@/lib/showingStatus";
import { getTorontoNow, isSlotStarted } from "@/lib/time";
import type { CityId, EnrichedSavedShowing, OpenMeteoForecast } from "@/lib/types";
import { getCityForecast } from "@/lib/weatherServer";

export const dynamic = "force-dynamic";

interface HomePageProps {
  searchParams: Promise<{ city?: string | string[] }>;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const params = await searchParams;
  const rawCity = Array.isArray(params.city) ? params.city[0] : params.city;
  const city = getCityById(rawCity);

  const torontoNow = getTorontoNow();

  // Load selected city's weather and upcoming saved showings in parallel
  const [weatherResult, showingsResult] = await Promise.all([
    getCityForecast(city),
    listShowingsFromDate(torontoNow.date),
  ]);

  const scoredDays =
    weatherResult.forecast !== null
      ? scoreForecastDays(weatherResult.forecast).map((day) => ({
          ...day,
          slots: day.slots.filter(
            (slot) => !isSlotStarted(slot.date, slot.startHour, torontoNow)
          ),
        }))
      : [];

  const allUpcomingSlots = scoredDays.flatMap((day) => day.slots);
  const rankedSlots = rankAvailableSlots(allUpcomingSlots);
  const bestSlot = pickBestSlot(allUpcomingSlots);

  // Filter upcoming showings and load forecasts for any other booked cities
  const upcomingShowings =
    showingsResult.status === "ok"
      ? showingsResult.showings.filter(
          (s) => !isSlotStarted(s.showingDate, s.startHour, torontoNow)
        )
      : [];

  const forecastsByCity = new Map<CityId, OpenMeteoForecast | null>();
  forecastsByCity.set(city.id, weatherResult.forecast);

  const extraCities = Array.from(
    new Set(upcomingShowings.map((s) => s.city))
  ).filter((c) => c !== city.id);

  if (extraCities.length > 0) {
    const extraResults = await Promise.all(
      extraCities.map(async (extraCityId) => ({
        cityId: extraCityId,
        result: await getCityForecast(getCityById(extraCityId)),
      }))
    );
    for (const item of extraResults) {
      forecastsByCity.set(item.cityId, item.result.forecast);
    }
  }

  const enrichedShowings: EnrichedSavedShowing[] = upcomingShowings.map(
    (showing) => {
      const cityForecast = forecastsByCity.get(showing.city) ?? null;
      const currentSlot = cityForecast
        ? scoreSlot(cityForecast, showing.showingDate, showing.startHour)
        : null;
      const forecastStatus = evaluateShowingForecastStatus(
        showing.bookedScore,
        showing.bookedLabel,
        currentSlot
      );

      return {
        ...showing,
        currentSlot,
        forecastStatus,
      };
    }
  );

  return (
    <div className="min-h-screen pb-24 lg:pb-12">
      <header className="border-b border-slate-800 bg-gradient-to-r from-slate-950 via-slate-900 to-teal-950 text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6 sm:py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 ring-1 ring-emerald-400/30 sm:h-11 sm:w-11">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="h-5 w-5 text-emerald-300 sm:h-6 sm:w-6"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3 10.5 12 3l9 7.5M5.25 9.75V20.25h13.5V9.75M9.75 20.25v-5.25h4.5v5.25"
                />
              </svg>
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight sm:text-2xl">
                Showing Day Planner
              </h1>
              <p className="hidden text-xs text-slate-300 sm:block sm:text-sm">
                Greater Toronto Area 7-day showing &amp; open house weather
                planner
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-slate-100 sm:px-3 sm:py-1.5 sm:text-xs">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            <span>{city.name} · ET</span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-3.5 pt-4 sm:px-6 sm:pt-6">
        <PlannerDashboard
          key={city.id}
          city={city}
          todayToronto={torontoNow.date}
          torontoHour={torontoNow.hour}
          weatherStatus={weatherResult.status}
          fetchedAt={weatherResult.fetchedAt}
          cacheWarning={
            weatherResult.status === "stale" ? weatherResult.cacheWarning : null
          }
          weatherErrorMessage={
            weatherResult.status === "error" ? weatherResult.errorMessage : null
          }
          days={scoredDays}
          rankedSlots={rankedSlots}
          bestSlot={bestSlot}
          showingsStatus={showingsResult.status}
          showingsErrorMessage={
            showingsResult.status === "error"
              ? showingsResult.errorMessage
              : null
          }
          showings={enrichedShowings}
        />
      </main>
    </div>
  );
}
