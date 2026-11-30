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
    <main className="mx-auto max-w-3xl px-4 py-6 sm:py-8">
      <header className="mb-5">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Showing Day Planner
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Find the best weather windows for Greater Toronto Area showings and
          open houses.
        </p>
      </header>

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
          showingsResult.status === "error" ? showingsResult.errorMessage : null
        }
        showings={enrichedShowings}
      />
    </main>
  );
}
