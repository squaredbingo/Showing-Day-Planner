import { z } from "zod";
import type { OpenMeteoForecast } from "./types";

const nullableNumberArray = z.array(z.number().finite().nullable());

export const openMeteoForecastSchema = z
  .object({
    hourly: z
      .object({
        time: z.array(z.string().min(1)).min(24),
        temperature_2m: nullableNumberArray,
        apparent_temperature: nullableNumberArray,
        precipitation_probability: nullableNumberArray,
        rain: nullableNumberArray,
        showers: nullableNumberArray,
        snowfall: nullableNumberArray,
        snow_depth: nullableNumberArray,
        weather_code: nullableNumberArray,
        wind_speed_10m: nullableNumberArray,
        wind_gusts_10m: nullableNumberArray,
        visibility: nullableNumberArray,
        cloud_cover: nullableNumberArray,
      })
      .refine(
        (h) => {
          const len = h.time.length;
          return (
            h.temperature_2m.length === len &&
            h.apparent_temperature.length === len &&
            h.precipitation_probability.length === len &&
            h.rain.length === len &&
            h.showers.length === len &&
            h.snowfall.length === len &&
            h.snow_depth.length === len &&
            h.weather_code.length === len &&
            h.wind_speed_10m.length === len &&
            h.wind_gusts_10m.length === len &&
            h.visibility.length === len &&
            h.cloud_cover.length === len
          );
        },
        { message: "Hourly arrays must match hourly.time length" }
      ),
    daily: z
      .object({
        time: z.array(z.string().min(1)).min(1),
        sunrise: z.array(z.string().nullable()),
        sunset: z.array(z.string().nullable()),
      })
      .refine(
        (d) => d.sunrise.length === d.time.length && d.sunset.length === d.time.length,
        { message: "Daily sunrise/sunset arrays must match daily.time length" }
      ),
  })
  .transform(
    (data): OpenMeteoForecast => ({
      hourly: data.hourly,
      daily: data.daily,
    })
  );

export function parseOpenMeteoForecast(raw: unknown): OpenMeteoForecast | null {
  const result = openMeteoForecastSchema.safeParse(raw);
  return result.success ? result.data : null;
}
