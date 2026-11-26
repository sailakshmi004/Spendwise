/**
 * Date helpers.
 *
 * Financial dates are calendar days, not instants:
 * - `date`, `month`, and `nextDueDate` columns are PostgreSQL `date`.
 * - Prisma returns them as JS Dates at 00:00:00 UTC, so we always read and write
 *   them as `YYYY-MM-DD` strings to avoid timezone drift.
 * - "Today" is resolved in the app timezone, because the server may run in UTC.
 */

export const APP_TIME_ZONE = "Asia/Kolkata";

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MONTH_KEY_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

const isoDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: APP_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Today's calendar date in the app timezone, as `YYYY-MM-DD`. */
export function todayISODate(now: Date = new Date()): string {
  return isoDateFormatter.format(now);
}

/** Current month in the app timezone, as `YYYY-MM`. */
export function currentMonthKey(now: Date = new Date()): string {
  return todayISODate(now).slice(0, 7);
}

/** Validates and converts `YYYY-MM-DD` into the UTC Date Prisma stores for `date`. */
export function parseISODate(value: string): Date {
  if (!ISO_DATE_PATTERN.test(value)) {
    throw new Error("Date must use the YYYY-MM-DD format");
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new Error("Invalid calendar date");
  }

  return date;
}

/** Converts a Prisma `date` value back to `YYYY-MM-DD`. */
export function toISODate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function monthKeyOf(date: Date): string {
  return toISODate(date).slice(0, 7);
}

export function assertMonthKey(value: string): string {
  if (!MONTH_KEY_PATTERN.test(value)) {
    throw new Error("Month must use the YYYY-MM format");
  }
  return value;
}

/** First day of the month, as stored in `Budget.month`. */
export function monthStart(monthKey: string): Date {
  return parseISODate(`${assertMonthKey(monthKey)}-01`);
}

/** Half-open range `[start, endExclusive)` used for `date >= start AND date < end`. */
export function monthRange(monthKey: string): { start: Date; endExclusive: Date } {
  const start = monthStart(monthKey);
  const endExclusive = new Date(
    Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 1),
  );

  return { start, endExclusive };
}

const monthLabelFormatter = new Intl.DateTimeFormat("en-IN", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

/** "November 2026" for `2026-11`. */
export function formatMonthLabel(monthKey: string): string {
  return monthLabelFormatter.format(monthStart(monthKey));
}

const shortMonthFormatter = new Intl.DateTimeFormat("en-IN", {
  month: "short",
  timeZone: "UTC",
});

/** "Nov" for `2026-11`, used on chart axes. */
export function formatShortMonthLabel(monthKey: string): string {
  return shortMonthFormatter.format(monthStart(monthKey));
}

/** Reads a `month` URL parameter, falling back to the current month. */
export function resolveMonthParam(
  raw: string | string[] | undefined,
  fallback: string = currentMonthKey(),
): string {
  const value = Array.isArray(raw) ? raw[0] : raw;

  return value && MONTH_KEY_PATTERN.test(value) ? value : fallback;
}

/**
 * The last `count` months ending at `endMonth`, oldest first.
 * Example: previousMonths("2026-02", 3) → ["2025-12", "2026-01", "2026-02"]
 */
export function previousMonths(endMonth: string, count: number): string[] {
  assertMonthKey(endMonth);

  if (!Number.isInteger(count) || count < 1) {
    throw new Error("count must be a positive integer");
  }

  const [year, month] = endMonth.split("-").map(Number);
  const months: string[] = [];

  for (let offset = count - 1; offset >= 0; offset -= 1) {
    const date = new Date(Date.UTC(year, month - 1 - offset, 1));
    const key = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
    months.push(key);
  }

  return months;
}

const dateLabelFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

/** "26 Nov 2026" for `2026-11-26`. */
export function formatDateLabel(isoDate: string): string {
  return dateLabelFormatter.format(parseISODate(isoDate));
}
