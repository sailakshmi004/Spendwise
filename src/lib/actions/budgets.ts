"use server";

import { revalidatePath } from "next/cache";

import {
  assertMonthKey,
  formatMonthLabel,
  monthStart,
  previousMonths,
} from "@/lib/dates";
import { parseAmount } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { firstFieldError } from "@/lib/validation-errors";
import { budgetFormSchema, type BudgetFormInput } from "@/lib/validations/budget";

/**
 * Write-side operations for budgets.
 *
 * Saving is an upsert keyed by (userId, categoryId, month), so setting a budget
 * twice for the same category and month updates it instead of creating a
 * duplicate. Ownership and category type are checked on the server.
 */

export type BudgetActionResult =
  | { ok: true }
  | {
      ok: false;
      error?: string;
      fieldErrors?: Partial<Record<keyof BudgetFormInput, string>>;
    };

export async function saveBudgetAction(
  input: BudgetFormInput,
): Promise<BudgetActionResult> {
  const user = await requireUser();
  const parsed = budgetFormSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      fieldErrors: firstFieldError<keyof BudgetFormInput>(parsed.error.issues),
    };
  }

  const { categoryId, month, amount } = parsed.data;

  const category = await prisma.category.findFirst({
    where: { id: categoryId, userId: user.id },
    select: { type: true },
  });

  if (!category) {
    return { ok: false, fieldErrors: { categoryId: "Choose one of your categories" } };
  }

  if (category.type !== "EXPENSE") {
    return {
      ok: false,
      fieldErrors: { categoryId: "Budgets can only be set for expense categories" },
    };
  }

  const monthDate = monthStart(month);
  const value = parseAmount(amount);

  await prisma.budget.upsert({
    where: {
      userId_categoryId_month: {
        userId: user.id,
        categoryId,
        month: monthDate,
      },
    },
    create: {
      userId: user.id,
      categoryId,
      month: monthDate,
      amount: value,
    },
    update: { amount: value },
  });

  revalidatePath("/budgets");
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function deleteBudgetAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const id = formData.get("id");

  if (typeof id !== "string" || id.length === 0) {
    return;
  }

  await prisma.budget.deleteMany({
    where: { id, userId: user.id },
  });

  revalidatePath("/budgets");
  revalidatePath("/dashboard");
}

export type CopyBudgetsResult =
  | { ok: true; copied: number }
  | { ok: false; error: string };

/**
 * Copies the previous month's budgets into `month`, skipping categories that
 * already have one. Amounts are copied exactly.
 */
export async function copyBudgetsFromPreviousMonthAction(
  month: string,
): Promise<CopyBudgetsResult> {
  const user = await requireUser();

  try {
    assertMonthKey(month);
  } catch {
    return { ok: false, error: "Invalid month" };
  }

  const [sourceMonth] = previousMonths(month, 2);

  const source = await prisma.budget.findMany({
    where: { userId: user.id, month: monthStart(sourceMonth) },
    select: { categoryId: true, amount: true },
  });

  if (source.length === 0) {
    return {
      ok: false,
      error: `No budgets in ${formatMonthLabel(sourceMonth)} to copy.`,
    };
  }

  const result = await prisma.budget.createMany({
    data: source.map((budget) => ({
      userId: user.id,
      categoryId: budget.categoryId,
      month: monthStart(month),
      amount: budget.amount,
    })),
    skipDuplicates: true,
  });

  if (result.count === 0) {
    return { ok: false, error: "All budgets for this month already exist." };
  }

  revalidatePath("/budgets");
  revalidatePath("/dashboard");
  return { ok: true, copied: result.count };
}
