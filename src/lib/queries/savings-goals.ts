import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { todayISODate, toISODate } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { savingsProgress } from "@/lib/savings-goal";

export type SavingsGoalItem = {
  id: string;
  name: string;
  targetAmount: string;
  savedAmount: string;
  remaining: string;
  overBy: string;
  percentage: number;
  completed: boolean;
  overdue: boolean;
  targetDate: string;
};

export type SavingsTotals = {
  saved: string;
  target: string;
  remaining: string;
};

export async function getSavingsGoals(userId: string): Promise<SavingsGoalItem[]> {
  const goals = await prisma.savingsGoal.findMany({
    where: { userId },
    orderBy: { targetDate: "asc" },
    select: {
      id: true,
      name: true,
      targetAmount: true,
      savedAmount: true,
      targetDate: true,
    },
  });

  const today = todayISODate();

  return goals.map((goal) => {
    const progress = savingsProgress(goal.targetAmount, goal.savedAmount);
    const targetDate = toISODate(goal.targetDate);

    return {
      id: goal.id,
      name: goal.name,
      targetAmount: goal.targetAmount.toFixed(2),
      savedAmount: goal.savedAmount.toFixed(2),
      remaining: progress.remaining.toFixed(2),
      overBy: progress.overBy.toFixed(2),
      percentage: progress.percentage,
      completed: progress.completed,
      overdue: !progress.completed && targetDate < today,
      targetDate,
    };
  });
}

export function summarizeSavings(items: SavingsGoalItem[]): SavingsTotals {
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
