import "server-only";

import { budgetProgress } from "@/lib/budget";
import { monthRange, monthStart } from "@/lib/dates";
import { ZERO } from "@/lib/money";
import { prisma } from "@/lib/prisma";

export type BudgetListItem = {
  id: string;
  amount: string;
  spent: string;
  remaining: string;
  overBy: string;
  percentage: number;
  over: boolean;
  category: {
    id: string;
    name: string;
    color: string | null;
  };
};

export type BudgetTotals = {
  budgeted: string;
  spent: string;
  remaining: string;
  over: boolean;
};

/**
 * Budgets for one month, each joined with the spending in that category for the
 * same month. "Spent" is always computed from transactions, never stored, so it
 * cannot drift from the ledger.
 */
export async function getBudgetsWithSpending(
  userId: string,
  month: string,
): Promise<BudgetListItem[]> {
  const { start, endExclusive } = monthRange(month);

  const [budgets, spending] = await Promise.all([
    prisma.budget.findMany({
      where: { userId, month: monthStart(month) },
      orderBy: { category: { name: "asc" } },
      select: {
        id: true,
        amount: true,
        category: { select: { id: true, name: true, color: true } },
      },
    }),
    prisma.transaction.groupBy({
      by: ["categoryId"],
      where: {
        userId,
        type: "EXPENSE",
        date: { gte: start, lt: endExclusive },
      },
      _sum: { amount: true },
    }),
  ]);

  const spentByCategory = new Map(
    spending.map((row) => [row.categoryId, row._sum.amount ?? ZERO]),
  );

  return budgets.map((budget) => {
    const spent = spentByCategory.get(budget.category.id) ?? ZERO;
    const progress = budgetProgress(budget.amount, spent);

    return {
      id: budget.id,
      amount: budget.amount.toFixed(2),
      spent: spent.toFixed(2),
      remaining: progress.remaining.toFixed(2),
      overBy: progress.overBy.toFixed(2),
      percentage: progress.percentage,
      over: progress.over,
      category: budget.category,
    };
  });
}
