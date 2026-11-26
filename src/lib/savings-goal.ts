import { Prisma } from "@/generated/prisma/client";

/**
 * Savings goal progress. Server-side only; the UI receives computed strings.
 *
 * Saving more than the target is allowed: the goal is complete at 100% and the
 * extra amount is reported separately.
 */
export function savingsProgress(
  targetAmount: Prisma.Decimal,
  savedAmount: Prisma.Decimal,
): {
  remaining: Prisma.Decimal;
  overBy: Prisma.Decimal;
  percentage: number;
  completed: boolean;
} {
  const completed = savedAmount.gte(targetAmount);
  const remaining = completed ? new Prisma.Decimal(0) : targetAmount.minus(savedAmount);

  return {
    remaining,
    overBy: completed ? savedAmount.minus(targetAmount) : new Prisma.Decimal(0),
    percentage: targetAmount.gt(0)
      ? Number(savedAmount.div(targetAmount).mul(100).toFixed(1))
      : 0,
    completed,
  };
}

export type SavingsTotals = {
  saved: string;
  target: string;
  remaining: string;
};

export type SavingsTotalInput = {
  savedAmount: string;
  targetAmount: string;
  remaining: string;
};

/** Totals across all goals. Remaining is the sum of per-goal remainders. */
export function summarizeSavings(items: SavingsTotalInput[]): SavingsTotals {
  const totals = items.reduce(
    (acc, item) => ({
      saved: acc.saved.plus(item.savedAmount),
      target: acc.target.plus(item.targetAmount),
      remaining: acc.remaining.plus(item.remaining),
    }),
    {
      saved: new Prisma.Decimal(0),
      target: new Prisma.Decimal(0),
      remaining: new Prisma.Decimal(0),
    },
  );

  return {
    saved: totals.saved.toFixed(2),
    target: totals.target.toFixed(2),
    remaining: totals.remaining.toFixed(2),
  };
}
