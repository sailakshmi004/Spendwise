"use server";

import { revalidatePath } from "next/cache";

import { monthStart } from "@/lib/dates";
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
