import type { Frequency } from "@/generated/prisma/client";

import { parseISODate } from "./dates";

/**
 * Recurring payment helpers (pure, no database access).
 *
 * Due dates are calendar days stored as UTC midnight, so all arithmetic here is
 * done in UTC. Month-based frequencies clamp to the last valid day: 31 Jan +
 * 1 month = 28 Feb (or 29 Feb in a leap year).
 */

export const FREQUENCY_LABELS: Record<Frequency, string> = {
  WEEKLY: "Weekly",
  MONTHLY: "Monthly",
  QUARTERLY: "Quarterly",
  YEARLY: "Yearly",
};

export const FREQUENCIES: Frequency[] = ["WEEKLY", "MONTHLY", "QUARTERLY", "YEARLY"];

const MILLISECONDS_PER_DAY = 86_400_000;

export function addDays(date: Date, days: number): Date {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + days),
  );
}

export function addMonthsClamped(date: Date, months: number): Date {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  const day = date.getUTCDate();

  const target = new Date(Date.UTC(year, month + months, 1));
  const lastDayOfTargetMonth = new Date(
    Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0),
  ).getUTCDate();

  return new Date(
    Date.UTC(
      target.getUTCFullYear(),
      target.getUTCMonth(),
      Math.min(day, lastDayOfTargetMonth),
    ),
  );
}

const MONTHS_BY_FREQUENCY: Record<Exclude<Frequency, "WEEKLY">, number> = {
  MONTHLY: 1,
  QUARTERLY: 3,
  YEARLY: 12,
};

/** The next due date after one paid occurrence. */
export function advanceDueDate(date: Date, frequency: Frequency): Date {
  if (frequency === "WEEKLY") {
    return addDays(date, 7);
  }

  return addMonthsClamped(date, MONTHS_BY_FREQUENCY[frequency]);
}

/** Whole days from `from` to `to`; positive when `to` is later. */
export function daysBetween(from: Date, to: Date): number {
  return Math.round((to.getTime() - from.getTime()) / MILLISECONDS_PER_DAY);
}

export type RecurringStatus =
  | "paused"
  | "overdue"
  | "dueToday"
  | "dueSoon"
  | "upcoming";

export const DUE_SOON_DAYS = 7;

/** Status is derived at read time so it is never stale. */
export function recurringStatus(
  dueDate: string,
  today: string,
  isActive: boolean,
): RecurringStatus {
  if (!isActive) {
    return "paused";
  }

  const days = daysBetween(parseISODate(today), parseISODate(dueDate));

  if (days < 0) {
    return "overdue";
  }

  if (days === 0) {
    return "dueToday";
  }

  return days <= DUE_SOON_DAYS ? "dueSoon" : "upcoming";
}
