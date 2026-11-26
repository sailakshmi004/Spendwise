import type { TransactionType } from "@/generated/prisma/client";

/**
 * URL filter parsing for the transaction list. Pure and server-only by nature
 * (no Prisma, no request APIs), so it can be unit tested directly.
 *
 * Invalid values are dropped rather than rejected: filters come from the URL
 * and must never cause a page error.
 */

export type TransactionFilters = {
  q?: string;
  type?: TransactionType;
  categoryId?: string;
  month?: string;
};

type RawSearchParams = Record<string, string | string[] | undefined>;

const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

function single(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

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
  if (month && MONTH_PATTERN.test(month)) {
    filters.month = month;
  }

  return filters;
}

export function hasActiveFilters(filters: TransactionFilters): boolean {
  return Boolean(filters.q || filters.type || filters.categoryId || filters.month);
}
