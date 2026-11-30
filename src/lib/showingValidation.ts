import { z } from "zod";
import { GTA_CITIES } from "./cities";
import { VALID_START_HOURS } from "./slots";
import {
  isDateWithinForecastWindow,
  isSlotStarted,
  type TorontoNow,
} from "./time";
import type { CityId, SlotStartHour } from "./types";

const ALLOWED_CITIES = GTA_CITIES.map((c) => c.id) as [CityId, ...CityId[]];

export const createShowingSchema = z.object({
  city: z.enum(ALLOWED_CITIES, {
    message: "Please choose a supported GTA city.",
  }),
  address: z
    .string()
    .trim()
    .min(3, "Address must be at least 3 characters.")
    .max(160, "Address must be 160 characters or fewer."),
  date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format."),
  startHour: z.coerce
    .number()
    .int()
    .refine(
      (h): h is SlotStartHour =>
        VALID_START_HOURS.includes(h as SlotStartHour),
      { message: "Please choose a valid time slot (10-12, 12-2, 2-4, or 4-6)." }
    ),
  agentName: z
    .string()
    .trim()
    .min(2, "Agent name must be at least 2 characters.")
    .max(80, "Agent name must be 80 characters or fewer."),
});

export type CreateShowingInput = z.infer<typeof createShowingSchema>;

export const showingIdSchema = z.string().uuid("Invalid showing ID.");

export function validateShowingTiming(
  date: string,
  startHour: SlotStartHour,
  torontoNow: TorontoNow
): string | null {
  if (!isDateWithinForecastWindow(date, torontoNow.date, 7)) {
    return "Showing date must be within the next 7 days (Toronto time).";
  }
  if (isSlotStarted(date, startHour, torontoNow)) {
    return "Cannot save a showing for a time slot that has already started.";
  }
  return null;
}
