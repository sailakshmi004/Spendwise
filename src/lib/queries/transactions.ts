import "server-only";

import { monthRange, toISODate } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { ZERO } from "@/lib/money";
import type { Prisma, TransactionType } from "@/generated/prisma/client";

/**
 * Read-side data access for transactions.
 *
 * These functions receive `userId` from the caller and always include it in the
 * `where` clause. The caller must obtain it from `requireUser()`; a user id from
 * the client is never used here.
 */

export const TRANSACTION_PAGE_SIZE = 200;

export type TransactionFilters = {
  q?: string;
  type?: TransactionType;
  categoryId?: string;
  month?: string;
};

export type CategoryOption = {
  id: string;
  name: string;
  type: TransactionType;
  color: string | null;
};

export type TransactionListItem = {
  id: string;
  type: TransactionType;
  amount: string;
  description: string | null;
  date: string;
  category: {
    id: string;
    name: string;
    color: string | null;
  };
};

export type TransactionSummary = {
  income: string;
  expense: string;
  net: string;
};

type TransactionRow = Prisma.TransactionGetPayload<{
  select: {
    id: true;
    type: true;
    amount: true;
    description: true;
    date: true;
    category: { select: { id: true; name: true; color: true } };
  };
}>;

type RawSearchParams = Record<string, string | string[] | undefined>;

function single(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/** Trusts nothing from the URL: invalid filters are dropped. */
export function parseTransactionFilters(params: RawSearchParams): TransactionFilters {
  const filters: TransactionFilters = {};

  const q = single(params.q)?.trim();
  if (q) {
    filters.q = q.slice(0, 100);
  }

  const type = single(params.type);
  if (type === "INCOME" || type === "EXPENSE") {
    filters.type = type;
  }

  const categoryId = single(params.categoryId)?.trim();
  if (categoryId) {
    filters.categoryId = categoryId.slice(0, 40);
  }

  const month = single(params.month)?.trim();
  if (month && /^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    filters.month = month;
  }

  return filters;
}

export function hasActiveFilters(filters: TransactionFilters): boolean {
  return Boolean(filters.q || filters.type || filters.categoryId || filters.month);
}

function buildWhere(
  userId: string,
  filters: TransactionFilters,
): Prisma.TransactionWhereInput {
  const where: Prisma.TransactionWhereInput = { userId };

  if (filters.type) {
    where.type = filters.type;
  }

  if (filters.categoryId) {
    where.categoryId = filters.categoryId;
  }

  if (filters.month) {
    const { start, endExclusive } = monthRange(filters.month);
    where.date = { gte: start, lt: endExclusive };
  }

  if (filters.q) {
    where.OR = [
      { description: { contains: filters.q, mode: "insensitive" } },
      { category: { name: { contains: filters.q, mode: "insensitive" } } },
    ];
  }

  return where;
}

function toListItem(row: TransactionRow): TransactionListItem {
  return {
    id: row.id,
    type: row.type,
    amount: row.amount.toFixed(2),
    description: row.description,
    date: toISODate(row.date),
    category: row.category,
  };
}

export async function getTransactions(
  userId: string,
  filters: TransactionFilters,
): Promise<{ items: TransactionListItem[]; total: number; limited: boolean }> {
  const where = buildWhere(userId, filters);

  const [rows, total] = await Promise.all([
    prisma.transaction.findMany({
      where,
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      take: TRANSACTION_PAGE_SIZE,
      select: {
        id: true,
        type: true,
        amount: true,
        description: true,
        date: true,
        category: { select: { id: true, name: true, color: true } },
      },
    }),
    prisma.transaction.count({ where }),
  ]);

  return {
    items: rows.map(toListItem),
    total,
    limited: total > rows.length,
  };
}

export async function getTransactionSummary(
  userId: string,
  filters: TransactionFilters,
): Promise<TransactionSummary> {
  const where = buildWhere(userId, filters);

  const grouped = await prisma.transaction.groupBy({
    by: ["type"],
    where,
    _sum: { amount: true },
  });

  const income =
    grouped.find((group) => group.type === "INCOME")?._sum.amount ?? ZERO;
  const expense =
    grouped.find((group) => group.type === "EXPENSE")?._sum.amount ?? ZERO;

  return {
    income: income.toFixed(2),
    expense: expense.toFixed(2),
    net: income.minus(expense).toFixed(2),
  };
}

export async function getCategoryOptions(userId: string): Promise<CategoryOption[]> {
  return prisma.category.findMany({
    where: { userId },
    orderBy: [{ type: "asc" }, { name: "asc" }],
    select: { id: true, name: true, type: true, color: true },
  });
}

export async function getRecentTransactions(
  userId: string,
  limit = 6,
): Promise<TransactionListItem[]> {
  const rows = await prisma.transaction.findMany({
    where: { userId },
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    take: limit,
    select: {
      id: true,
      type: true,
      amount: true,
      description: true,
      date: true,
      category: { select: { id: true, name: true, color: true } },
    },
  });

  return rows.map(toListItem);
}
