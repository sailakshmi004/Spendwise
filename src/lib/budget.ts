import { Prisma } from "@/generated/prisma/client";

/**
 * Budget progress math. Server-side only; the UI receives the computed strings
 * so no money arithmetic happens in the browser.
 */
export function budgetProgress(
  amount: Prisma.Decimal,
  spent: Prisma.Decimal,
): {
  remaining: Prisma.Decimal;
  overBy: Prisma.Decimal;
  percentage: number;
  over: boolean;
} {
  const remaining = amount.minus(spent);
  const over = remaining.lt(0);

  return {
    remaining,
    overBy: over ? remaining.abs() : new Prisma.Decimal(0),
    // How much of the budget is used. Can exceed 100 when over budget.
    percentage: amount.gt(0)
      ? Number(spent.div(amount).mul(100).toFixed(1))
      : 0,
    over,
  };
}

export type BudgetTotals = {
  budgeted: string;
  spent: string;
  remaining: string;
  over: boolean;
};

export type BudgetTotalInput = {
  amount: string;
  spent: string;
};

/** Totals across the budgets currently shown (already filtered by month). */
export function summarizeBudgets(items: BudgetTotalInput[]): BudgetTotals {
  const totals = items.reduce(
    (acc, item) => ({
      budgeted: acc.budgeted.plus(item.amount),
      spent: acc.spent.plus(item.spent),
    }),
    {
      budgeted: new Prisma.Decimal(0),
      spent: new Prisma.Decimal(0),
    },
  );

  const remaining = totals.budgeted.minus(totals.spent);

  return {
    budgeted: totals.budgeted.toFixed(2),
    spent: totals.spent.toFixed(2),
    remaining: remaining.toFixed(2),
    over: remaining.lt(0),
  };
}
