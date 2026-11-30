import type { SlotStartHour } from "./types";

export const TORONTO_TIMEZONE = "America/Toronto";

export interface TorontoNow {
  date: string; // YYYY-MM-DD
  hour: number; // 0-23
  minute: number; // 0-59
}

const torontoPartsFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: TORONTO_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/**
 * Computes the current Toronto wall-clock date, hour, and minute from an instant.
 * Defaults to the current system clock when no Date is passed.
 */
export function getTorontoNow(instant: Date = new Date()): TorontoNow {
  const parts = torontoPartsFormatter.formatToParts(instant);
  const lookup = (type: Intl.DateTimeFormatPartTypes): string => {
    const part = parts.find((p) => p.type === type);
    if (!part) {
      throw new Error(`Missing date part "${type}" from Intl.DateTimeFormat`);
    }
    return part.value;
  };

  return {
    date: `${lookup("year")}-${lookup("month")}-${lookup("day")}`,
    hour: Number(lookup("hour")),
    minute: Number(lookup("minute")),
  };
}

export interface ParsedLocalDateTime {
  date: string; // YYYY-MM-DD
  hour: number;
  minute: number;
  minutesFromMidnight: number;
}

/**
 * Parses an offset-less local timestamp string like "2026-11-30T16:45"
 * without ever passing it to `new Date()`.
 */
export function parseLocalDateTime(value: string): ParsedLocalDateTime | null {
  const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})$/.exec(value.trim());
  if (!match) {
    return null;
  }

  const [, date, hourStr, minuteStr] = match;
  const hour = Number(hourStr);
  const minute = Number(minuteStr);

  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    return null;
  }

  return {
    date,
    hour,
    minute,
    minutesFromMidnight: hour * 60 + minute,
  };
}

/**
 * Formats a date string and hour into an Open-Meteo hourly key: "YYYY-MM-DDTHH:00".
 */
export function formatHourlyKey(date: string, hour: number): string {
  const paddedHour = String(hour).padStart(2, "0");
  return `${date}T${paddedHour}:00`;
}

/**
 * Adds `days` to a YYYY-MM-DD date string using UTC calendar math so
 * host/browser timezones never shift the day.
 */
export function addDaysToDate(dateStr: string, days: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) {
    throw new Error(`Invalid YYYY-MM-DD date string: ${dateStr}`);
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const utcDate = new Date(Date.UTC(year, month - 1, day + days));
  const outYear = utcDate.getUTCFullYear();
  const outMonth = String(utcDate.getUTCMonth() + 1).padStart(2, "0");
  const outDay = String(utcDate.getUTCDate()).padStart(2, "0");
  return `${outYear}-${outMonth}-${outDay}`;
}

/**
 * Returns true if the showing slot has already started in Toronto time.
 * For example, a 10-12 slot is considered started once Toronto time reaches 10:00.
 */
export function isSlotStarted(
  date: string,
  startHour: SlotStartHour,
  torontoNow: TorontoNow
): boolean {
  if (date < torontoNow.date) {
    return true;
  }
  if (date > torontoNow.date) {
    return false;
  }
  return torontoNow.hour >= startHour;
}

/**
 * Checks whether a YYYY-MM-DD date falls within [today, today + forecastDays - 1].
 */
export function isDateWithinForecastWindow(
  date: string,
  todayToronto: string,
  forecastDays = 7
): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return false;
  }
  const maxDate = addDaysToDate(todayToronto, forecastDays - 1);
  return date >= todayToronto && date <= maxDate;
}

const dateHeadingFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "UTC",
  weekday: "short",
  month: "short",
  day: "numeric",
});

/**
 * Formats "2026-11-30" as "Mon, Nov 30" (or "Today · Mon, Nov 30").
 */
export function formatDateHeading(dateStr: string, todayToronto?: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) {
    return dateStr;
  }

  const utcDate = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  );
  const formatted = dateHeadingFormatter.format(utcDate);

  if (todayToronto && dateStr === todayToronto) {
    return `Today · ${formatted}`;
  }
  if (todayToronto && dateStr === addDaysToDate(todayToronto, 1)) {
    return `Tomorrow · ${formatted}`;
  }
  return formatted;
}

/**
 * Formats an offset-less "YYYY-MM-DDTHH:MM" string into 12-hour time like "4:43 PM".
 */
export function formatLocalTime12h(localDateTime: string): string {
  const parsed = parseLocalDateTime(localDateTime);
  if (!parsed) {
    return localDateTime;
  }
  const period = parsed.hour >= 12 ? "PM" : "AM";
  const hour12 = parsed.hour % 12 === 0 ? 12 : parsed.hour % 12;
  const minuteStr = String(parsed.minute).padStart(2, "0");
  return `${hour12}:${minuteStr} ${period}`;
}

const torontoTimestampFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: TORONTO_TIMEZONE,
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

/**
 * Formats a real UTC ISO timestamp (like weather_cache.fetched_at) in Toronto time.
 */
export function formatUtcTimestampInToronto(isoTimestamp: string): string {
  const ms = Date.parse(isoTimestamp);
  if (Number.isNaN(ms)) {
    return "recently";
  }
  return `${torontoTimestampFormatter.format(new Date(ms))} ET`;
}
