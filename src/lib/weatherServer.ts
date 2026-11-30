import "server-only";
import { getSupabaseAdmin } from "./supabaseAdmin";
import type { City, CityId, OpenMeteoForecast } from "./types";
import {
  getCityForecastWithCache,
  type WeatherCacheRow,
  type WeatherCacheStore,
  type WeatherResult,
} from "./weatherCache";

function createSupabaseWeatherStore(): WeatherCacheStore | null {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return null;
  }

  return {
    async get(city: CityId): Promise<WeatherCacheRow | null> {
      const { data, error } = await supabase
        .from("weather_cache")
        .select("city, payload, fetched_at")
        .eq("city", city)
        .maybeSingle();

      if (error) {
        throw error;
      }
      if (!data) {
        return null;
      }

      return {
        city: data.city as CityId,
        payload: data.payload,
        fetchedAt: data.fetched_at as string,
      };
    },

    async upsert(
      city: CityId,
      payload: OpenMeteoForecast,
      fetchedAt: string
    ): Promise<void> {
      const { error } = await supabase.from("weather_cache").upsert(
        {
          city,
          payload,
          fetched_at: fetchedAt,
        },
        { onConflict: "city" }
      );

      if (error) {
        throw error;
      }
    },
  };
}

/**
 * Server-only helper that fetches a city's forecast through Supabase weather_cache.
 */
export async function getCityForecast(city: City): Promise<WeatherResult> {
  const store = createSupabaseWeatherStore();
  return getCityForecastWithCache(city, { store });
}
