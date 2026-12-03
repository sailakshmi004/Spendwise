import "server-only";

import type { TransactionType } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

export type ExpenseCategoryOption = {
  id: string;
  name: string;
  color: string | null;
};

export type CategoryWithUsage = {
  id: string;
  name: string;
  type: TransactionType;
  color: string | null;
  transactionCount: number;
  budgetCount: number;
  recurringCount: number;
  /** A category can only be deleted when nothing references it. */
  deletable: boolean;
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

/**
 * All categories with reference counts, so the UI can explain why a category
 * cannot be deleted. Counts are computed in SQL and scoped to the user.
 */
export async function getCategoriesWithUsage(
  userId: string,
): Promise<CategoryWithUsage[]> {
  const [categories, transactions, budgets, recurring] = await Promise.all([
    prisma.category.findMany({
      where: { userId },
      orderBy: [{ type: "asc" }, { name: "asc" }],
      select: { id: true, name: true, type: true, color: true },
    }),
    prisma.transaction.groupBy({
      by: ["categoryId"],
      where: { userId },
      _count: { _all: true },
    }),
    prisma.budget.groupBy({
      by: ["categoryId"],
      where: { userId },
      _count: { _all: true },
    }),
    prisma.recurringPayment.groupBy({
      by: ["categoryId"],
      where: { userId, categoryId: { not: null } },
      _count: { _all: true },
    }),
  ]);

  const transactionById = new Map(
    transactions.map((row) => [row.categoryId, row._count._all]),
  );
  const budgetsById = new Map(budgets.map((row) => [row.categoryId, row._count._all]));
  const recurringById = new Map(
    recurring
      .filter((row): row is typeof row & { categoryId: string } => row.categoryId !== null)
      .map((row) => [row.categoryId, row._count._all]),
  );

  return categories.map((category) => {
    const transactionCount = transactionById.get(category.id) ?? 0;
    const budgetCount = budgetsById.get(category.id) ?? 0;
    const recurringCount = recurringById.get(category.id) ?? 0;

    return {
      id: category.id,
      name: category.name,
      type: category.type,
      color: category.color,
      transactionCount,
      budgetCount,
      recurringCount,
      deletable: transactionCount + budgetCount + recurringCount === 0,
    };
  });
}

export type SimpleCategoryOption = {
  id: string;
  name: string;
  color: string | null;
};

export async function getIncomeCategoryOptions(
  userId: string,
): Promise<SimpleCategoryOption[]> {
  return prisma.category.findMany({
    where: { userId, type: "INCOME" },
    orderBy: { name: "asc" },
    select: { id: true, name: true, color: true },
  });
}
