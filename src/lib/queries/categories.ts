import "server-only";

import { prisma } from "@/lib/prisma";

export type ExpenseCategoryOption = {
  id: string;
  name: string;
  color: string | null;
};

/** Expense categories only: budgets and recurring payments cannot use income. */
export async function getExpenseCategoryOptions(
  userId: string,
): Promise<ExpenseCategoryOption[]> {
  return prisma.category.findMany({
    where: { userId, type: "EXPENSE" },
    orderBy: { name: "asc" },
    select: { id: true, name: true, color: true },
  });
}
