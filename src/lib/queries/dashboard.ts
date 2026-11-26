import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { formatShortMonthLabel, monthRange, previousMonths } from "@/lib/dates";
import { ZERO } from "@/lib/money";
import { prisma } from "@/lib/prisma";

/**
 * Read-side data access for the dashboard.
 *
 * Every query is scoped by the caller's `userId` (from `requireUser()`).
 * Money sums are returned as fixed strings; Decimal arithmetic stays in SQL or
 * in `Decimal` methods, never in floating point.
 */

export type CategorySlice = {
  name: string;
  amount: string;
  color: string;
  percentage: number;
};

export type TrendPoint = {
  month: string;
  label: string;
  income: string;
  expense: string;
};

const OTHER_COLOR = "#94a3b8";

export async function getAllTimeBalance(userId: string): Promise<string> {
  const grouped = await prisma.transaction.groupBy({
    by: ["type"],
    where: { userId },
    _sum: { amount: true },
  });

  const income =
    grouped.find((group) => group.type === "INCOME")?._sum.amount ?? ZERO;
  const expense =
    grouped.find((group) => group.type === "EXPENSE")?._sum.amount ?? ZERO;

  return income.minus(expense).toFixed(2);
}

export async function getSavingsTotal(userId: string): Promise<string> {
  const result = await prisma.savingsGoal.aggregate({
    where: { userId },
    _sum: { savedAmount: true },
  });

  return (result._sum.savedAmount ?? ZERO).toFixed(2);
}

/**
 * Expense totals per category for one month, largest first.
 * Categories beyond `limit` are folded into a single "Other" slice.
 */
export async function getCategoryBreakdown(
  userId: string,
  month: string,
  limit = 7,
): Promise<CategorySlice[]> {
  const { start, endExclusive } = monthRange(month);

  const grouped = await prisma.transaction.groupBy({
    by: ["categoryId"],
    where: {
      userId,
      type: "EXPENSE",
      date: { gte: start, lt: endExclusive },
    },
    _sum: { amount: true },
    orderBy: { _sum: { amount: "desc" } },
  });

  if (grouped.length === 0) {
    return [];
  }

  const total = grouped.reduce(
    (sum, row) => sum.plus(row._sum.amount ?? ZERO),
    new Prisma.Decimal(0),
  );

  if (total.lte(0)) {
    return [];
  }

  const top = grouped.slice(0, limit);
  const rest = grouped.slice(limit);

  const categories = await prisma.category.findMany({
    where: { id: { in: top.map((row) => row.categoryId) }, userId },
    select: { id: true, name: true, color: true },
  });
  const categoryById = new Map(categories.map((category) => [category.id, category]));

  const slices: CategorySlice[] = top.map((row) => {
    const category = categoryById.get(row.categoryId);
    const amount = row._sum.amount ?? ZERO;

    return {
      name: category?.name ?? "Uncategorised",
      amount: amount.toFixed(2),
      color: category?.color ?? OTHER_COLOR,
      percentage: Number(amount.div(total).mul(100).toFixed(1)),
    };
  });

  if (rest.length > 0) {
    const restTotal = rest.reduce(
      (sum, row) => sum.plus(row._sum.amount ?? ZERO),
      new Prisma.Decimal(0),
    );

    slices.push({
      name: "Other",
      amount: restTotal.toFixed(2),
      color: OTHER_COLOR,
      percentage: Number(restTotal.div(total).mul(100).toFixed(1)),
    });
  }

  return slices;
}

/** Income and expense for each of the last `count` months, oldest first. */
export async function getMonthlyTrend(
  userId: string,
  endMonth: string,
  count = 6,
): Promise<TrendPoint[]> {
  const months = previousMonths(endMonth, count);

  return Promise.all(
    months.map(async (month) => {
      const { start, endExclusive } = monthRange(month);

      const grouped = await prisma.transaction.groupBy({
        by: ["type"],
        where: { userId, date: { gte: start, lt: endExclusive } },
        _sum: { amount: true },
      });

      const income =
        grouped.find((group) => group.type === "INCOME")?._sum.amount ?? ZERO;
      const expense =
        grouped.find((group) => group.type === "EXPENSE")?._sum.amount ?? ZERO;

      return {
        month,
        label: formatShortMonthLabel(month),
        income: income.toFixed(2),
        expense: expense.toFixed(2),
      };
    }),
  );
}
