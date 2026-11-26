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
