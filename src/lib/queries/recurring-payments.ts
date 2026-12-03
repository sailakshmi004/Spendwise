import "server-only";

import type { Frequency } from "@/generated/prisma/client";
import { todayISODate, toISODate } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { recurringStatus, type RecurringStatus } from "@/lib/recurring";

export type RecurringPaymentItem = {
  id: string;
  name: string;
  amount: string;
  frequency: Frequency;
  nextDueDate: string;
  lastPaidAt: string | null;
  isActive: boolean;
  status: RecurringStatus;
  category: {
    id: string;
    name: string;
    color: string | null;
  } | null;
};

export async function getRecurringPayments(
  userId: string,
): Promise<RecurringPaymentItem[]> {
  const rows = await prisma.recurringPayment.findMany({
    where: { userId },
    orderBy: [{ isActive: "desc" }, { nextDueDate: "asc" }],
    select: {
      id: true,
      name: true,
      amount: true,
      frequency: true,
      nextDueDate: true,
      lastPaidAt: true,
      isActive: true,
      category: { select: { id: true, name: true, color: true } },
    },
  });

  const today = todayISODate();

  return rows.map((row) => {
    const nextDueDate = toISODate(row.nextDueDate);

    return {
      id: row.id,
      name: row.name,
      amount: row.amount.toFixed(2),
      frequency: row.frequency,
      nextDueDate,
      lastPaidAt: row.lastPaidAt ? todayISODate(row.lastPaidAt) : null,
      isActive: row.isActive,
      status: recurringStatus(nextDueDate, today, row.isActive),
      category: row.category,
    };
  });
}

export type UpcomingBill = {
  id: string;
  name: string;
  amount: string;
  nextDueDate: string;
  status: RecurringStatus;
};

/** Active payments due soonest, including overdue ones. */
export async function getUpcomingBills(
  userId: string,
  limit = 5,
): Promise<UpcomingBill[]> {
  const rows = await prisma.recurringPayment.findMany({
    where: { userId, isActive: true },
    orderBy: { nextDueDate: "asc" },
    take: limit,
    select: { id: true, name: true, amount: true, nextDueDate: true },
  });

  const today = todayISODate();

  return rows.map((row) => {
    const nextDueDate = toISODate(row.nextDueDate);

    return {
      id: row.id,
      name: row.name,
      amount: row.amount.toFixed(2),
      nextDueDate,
      status: recurringStatus(nextDueDate, today, true),
    };
  });
}
