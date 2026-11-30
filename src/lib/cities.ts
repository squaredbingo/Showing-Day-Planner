import type { City, CityId } from "./types";

export const GTA_CITIES: readonly City[] = [
  { id: "toronto", name: "Toronto", latitude: 43.6532, longitude: -79.3832 },
  {
    id: "mississauga",
    name: "Mississauga",
    latitude: 43.589,
    longitude: -79.6441,
  },
  { id: "brampton", name: "Brampton", latitude: 43.7315, longitude: -79.7624 },
  { id: "vaughan", name: "Vaughan", latitude: 43.8361, longitude: -79.4983 },
  { id: "oakville", name: "Oakville", latitude: 43.4675, longitude: -79.6877 },
  { id: "milton", name: "Milton", latitude: 43.5183, longitude: -79.8774 },
] as const;

export const DEFAULT_CITY_ID: CityId = "toronto";

export function isValidCityId(value: string): value is CityId {
  return GTA_CITIES.some((city) => city.id === value);
}

export function getCityById(id: string | null | undefined): City {
  const match = GTA_CITIES.find((city) => city.id === id);
  return match ?? GTA_CITIES[0];
}
