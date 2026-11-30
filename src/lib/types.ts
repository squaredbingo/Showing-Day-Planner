export type CityId =
  | "brampton"
  | "mississauga"
  | "toronto"
  | "vaughan"
  | "oakville"
  | "milton";

export interface City {
  id: CityId;
  name: string;
  latitude: number;
  longitude: number;
}

export type SlotStartHour = 10 | 12 | 14 | 16;

export type SlotSlug = "10-12" | "12-2" | "2-4" | "4-6";

export interface ShowingSlotDef {
  slug: SlotSlug;
  startHour: SlotStartHour;
  endHour: number;
  label: string;
  shortLabel: string;
}

export type ForecastLabel = "Great" | "Good" | "Fair" | "Poor";

export interface OpenMeteoHourly {
  time: string[];
  temperature_2m: Array<number | null>;
  apparent_temperature: Array<number | null>;
  precipitation_probability: Array<number | null>;
  rain: Array<number | null>;
  showers: Array<number | null>;
  snowfall: Array<number | null>;
  snow_depth: Array<number | null>;
  weather_code: Array<number | null>;
  wind_speed_10m: Array<number | null>;
  wind_gusts_10m: Array<number | null>;
  visibility: Array<number | null>;
  cloud_cover: Array<number | null>;
}

export interface OpenMeteoDaily {
  time: string[];
  sunrise: Array<string | null>;
  sunset: Array<string | null>;
}

export interface OpenMeteoForecast {
  hourly: OpenMeteoHourly;
  daily: OpenMeteoDaily;
}

export interface SlotMetrics {
  avgTempC: number;
  avgFeelsLikeC: number;
  maxRainProbPct: number;
  totalRainMm: number;
  totalSnowfallCm: number;
  avgWindSpeedKmh: number;
  maxGustKmh: number;
  minVisibilityM: number;
  avgCloudCoverPct: number;
  maxSnowDepthM: number;
  priorRainMm: number;
  sunsetTime: string;
}

export interface PenaltyItem {
  key: string;
  points: number;
  shortReason: string;
}

export interface AvailableScoredSlot {
  status: "available";
  date: string;
  startHour: SlotStartHour;
  slotSlug: SlotSlug;
  slotLabel: string;
  score: number;
  label: ForecastLabel;
  reason: string;
  penalties: PenaltyItem[];
  hardCapReason: string | null;
  metrics: SlotMetrics;
}

export interface UnavailableScoredSlot {
  status: "unavailable";
  date: string;
  startHour: SlotStartHour;
  slotSlug: SlotSlug;
  slotLabel: string;
  score: null;
  label: null;
  reason: "Forecast unavailable";
}

export type ScoredSlot = AvailableScoredSlot | UnavailableScoredSlot;

export interface DayForecast {
  date: string;
  sunrise: string | null;
  sunset: string | null;
  slots: ScoredSlot[];
}

export type ShowingForecastStatus =
  | "turned_bad"
  | "booked_poor"
  | "ok"
  | "unavailable";

export interface ShowingStatusResult {
  status: ShowingForecastStatus;
  scoreDelta: number | null;
  message: string;
}

export interface SavedShowing {
  id: string;
  city: CityId;
  address: string;
  showingDate: string; // YYYY-MM-DD
  startHour: SlotStartHour;
  agentName: string;
  bookedScore: number;
  bookedLabel: ForecastLabel;
  bookedReason: string;
  createdAt: string;
}

export interface EnrichedSavedShowing extends SavedShowing {
  currentSlot: ScoredSlot | null;
  forecastStatus: ShowingStatusResult;
}
