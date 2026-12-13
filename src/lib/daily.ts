/**
 * Daily calendar. A puzzle "day" runs midnight to midnight in America/Los_Angeles.
 * All day arithmetic happens on calendar dates (YYYY-MM-DD), never on raw
 * timestamps, so daylight-saving transitions cannot shift a day.
 */

export const TIME_ZONE = "America/Los_Angeles";
/** Calendar date of puzzle No. 1. */
export const EPOCH_DATE = "2026-12-01";

const MS_PER_DAY = 86_400_000;

const partsFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

function zonedParts(instant: Date) {
  const out: Record<string, number> = {};
  for (const p of partsFormatter.formatToParts(instant)) {
    if (p.type !== "literal") out[p.type] = Number(p.value);
  }
  return out as { year: number; month: number; day: number; hour: number; minute: number; second: number };
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}

/** The puzzle calendar date (YYYY-MM-DD) at a given instant. */
export function puzzleDate(instant: Date = new Date()): string {
  const p = zonedParts(instant);
  return `${p.year}-${pad(p.month)}-${pad(p.day)}`;
}

function dateToUtcDays(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return Date.UTC(y, m - 1, d) / MS_PER_DAY;
}

function utcDaysToDate(days: number): string {
  const dt = new Date(days * MS_PER_DAY);
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
}

export function numberForDate(date: string): number {
  return dateToUtcDays(date) - dateToUtcDays(EPOCH_DATE) + 1;
}

export function dateForNumber(n: number): string {
  return utcDaysToDate(dateToUtcDays(EPOCH_DATE) + n - 1);
}

export function todayNumber(instant: Date = new Date()): number {
  return numberForDate(puzzleDate(instant));
}

/** Minutes that TIME_ZONE is offset from UTC at an instant (e.g. -480 for PST). */
function offsetMinutes(instant: Date): number {
  const p = zonedParts(instant);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return Math.round((asUtc - Math.floor(instant.getTime() / 1000) * 1000) / 60_000);
}

/** The instant the next puzzle unlocks (next local midnight), DST-aware. */
export function nextResetAt(instant: Date = new Date()): Date {
  const tomorrow = utcDaysToDate(dateToUtcDays(puzzleDate(instant)) + 1);
  const [y, m, d] = tomorrow.split("-").map(Number);
  const wallMidnight = Date.UTC(y, m - 1, d);
  // Two passes settle the offset even when midnight sits next to a DST switch.
  let guess = wallMidnight - offsetMinutes(new Date(wallMidnight)) * 60_000;
  guess = wallMidnight - offsetMinutes(new Date(guess)) * 60_000;
  return new Date(guess);
}

export function formatPuzzleDate(date: string, style: "long" | "short" = "long"): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    weekday: style === "long" ? "long" : undefined,
    month: style === "long" ? "long" : "short",
    day: "numeric",
    year: style === "short" ? "numeric" : undefined,
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

export function formatNumber(n: number): string {
  return String(n).padStart(3, "0");
}
