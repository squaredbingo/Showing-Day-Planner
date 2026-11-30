import type { ShowingSlotDef, SlotSlug, SlotStartHour } from "./types";

export const SHOWING_SLOTS: readonly ShowingSlotDef[] = [
  {
    slug: "10-12",
    startHour: 10,
    endHour: 12,
    label: "10:00 AM – 12:00 PM",
    shortLabel: "10–12",
  },
  {
    slug: "12-2",
    startHour: 12,
    endHour: 14,
    label: "12:00 PM – 2:00 PM",
    shortLabel: "12–2",
  },
  {
    slug: "2-4",
    startHour: 14,
    endHour: 16,
    label: "2:00 PM – 4:00 PM",
    shortLabel: "2–4",
  },
  {
    slug: "4-6",
    startHour: 16,
    endHour: 18,
    label: "4:00 PM – 6:00 PM",
    shortLabel: "4–6",
  },
] as const;

export const VALID_START_HOURS: readonly SlotStartHour[] = [10, 12, 14, 16];

export function isValidStartHour(hour: number): hour is SlotStartHour {
  return VALID_START_HOURS.includes(hour as SlotStartHour);
}

export function getSlotByStartHour(startHour: SlotStartHour): ShowingSlotDef {
  const found = SHOWING_SLOTS.find((slot) => slot.startHour === startHour);
  if (!found) {
    throw new Error(`Unsupported slot start hour: ${startHour}`);
  }
  return found;
}

export function getSlotBySlug(slug: SlotSlug): ShowingSlotDef {
  const found = SHOWING_SLOTS.find((slot) => slot.slug === slug);
  if (!found) {
    throw new Error(`Unsupported slot slug: ${slug}`);
  }
  return found;
}
