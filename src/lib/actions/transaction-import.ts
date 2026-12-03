"use server";

import { revalidatePath } from "next/cache";

import { Prisma } from "@/generated/prisma/client";
import { toISODate } from "@/lib/dates";
import { normalizeImportRows } from "@/lib/import-rows";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import {
  importRequestSchema,
  type ImportRequestInput,
} from "@/lib/validations/transaction-import";

/**
 * Imports reviewed CSV rows.
 *
 * The client sends normalised rows; this action re-validates every value,
 * resolves categories by name (falling back to the chosen defaults), skips rows
 * that already exist, and reports what happened. Nothing is trusted from the
 * browser.
 */

export type ImportResult =
  | { ok: true; imported: number; duplicates: number; invalid: number }
  | { ok: false; error: string };

function duplicateKey(
  date: string,
  type: string,
  amount: string,
  categoryId: string,
  description: string | null,
): string {
  return `${date}|${type}|${amount}|${categoryId}|${description ?? ""}`;
}

export async function importTransactionsAction(
  input: ImportRequestInput,
): Promise<ImportResult> {
  const user = await requireUser();
  const parsed = importRequestSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: "The file could not be read, or it has more than 2000 rows.",
    };
  }

  const { rows, expenseCategoryId, incomeCategoryId } = parsed.data;

  const categories = await prisma.category.findMany({
    where: { userId: user.id },
    select: { id: true, name: true, type: true },
  });

  const byId = new Map(categories.map((category) => [category.id, category]));
  const expenseDefault = expenseCategoryId ? byId.get(expenseCategoryId) : undefined;
  const incomeDefault = incomeCategoryId ? byId.get(incomeCategoryId) : undefined;

  if (expenseCategoryId && expenseDefault?.type !== "EXPENSE") {
    return { ok: false, error: "Choose a valid expense category." };
  }

  if (incomeCategoryId && incomeDefault?.type !== "INCOME") {
    return { ok: false, error: "Choose a valid income category." };
  }

  const byNameAndType = new Map(
    categories.map((category) => [
      `${category.type}:${category.name.toLowerCase()}`,
      category,
    ]),
  );

  const normalized = normalizeImportRows(rows);

  const needsExpense = normalized.rows.some((row) => row.type === "EXPENSE");
  const needsIncome = normalized.rows.some((row) => row.type === "INCOME");

  if (needsExpense && !expenseDefault) {
    return { ok: false, error: "Choose a default expense category." };
  }

  if (needsIncome && !incomeDefault) {
    return { ok: false, error: "Choose a default income category." };
  }

  const prepared = normalized.rows.flatMap((row) => {
    const matched = row.categoryName
      ? byNameAndType.get(`${row.type}:${row.categoryName.toLowerCase()}`)
      : undefined;

    const category =
      matched ?? (row.type === "INCOME" ? incomeDefault : expenseDefault);

    if (!category) {
      return [];
    }

    return [
      {
        date: row.date,
        type: row.type,
        amount: row.amount,
        description: row.description,
        categoryId: category.id,
      },
    ];
  });

  let duplicates = 0;
  const toInsert: typeof prepared = [];

  if (prepared.length > 0) {
    const dates = prepared.map((row) => row.date).sort();
    const existing = await prisma.transaction.findMany({
      where: {
        userId: user.id,
        date: {
          gte: new Date(`${dates[0]}T00:00:00.000Z`),
          lte: new Date(`${dates[dates.length - 1]}T00:00:00.000Z`),
        },
      },
      select: {
        date: true,
        type: true,
        amount: true,
        categoryId: true,
        description: true,
      },
    });

    const seen = new Set(
      existing.map((row) =>
        duplicateKey(
          toISODate(row.date),
          row.type,
          row.amount.toFixed(2),
          row.categoryId,
          row.description,
        ),
      ),
    );

    for (const row of prepared) {
      const key = duplicateKey(
        row.date,
        row.type,
        row.amount,
        row.categoryId,
        row.description,
      );

      if (seen.has(key)) {
        duplicates += 1;
        continue;
      }

      seen.add(key);
      toInsert.push(row);
    }
  }

  if (toInsert.length > 0) {
    await prisma.transaction.createMany({
      data: toInsert.map((row) => ({
        userId: user.id,
        categoryId: row.categoryId,
        type: row.type,
        amount: new Prisma.Decimal(row.amount),
        date: new Date(`${row.date}T00:00:00.000Z`),
        description: row.description,
      })),
    });
  }

  if (toInsert.length > 0) {
    revalidatePath("/transactions");
    revalidatePath("/dashboard");
    revalidatePath("/budgets");
  }

  return {
    ok: true,
    imported: toInsert.length,
    duplicates,
    invalid: normalized.invalid,
  };
}
