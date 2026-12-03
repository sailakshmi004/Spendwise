"use server";

import { revalidatePath } from "next/cache";

import { parseISODate } from "@/lib/dates";
import { parseAmount } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { advanceDueDate } from "@/lib/recurring";
import { requireUser } from "@/lib/session";
import { firstFieldError } from "@/lib/validation-errors";
import {
  recurringPaymentFormSchema,
  type RecurringPaymentFormInput,
} from "@/lib/validations/recurring-payment";

/**
 * Write-side operations for recurring payments.
 *
 * Marking a payment as paid advances the due date by exactly one period and
 * sets lastPaidAt. It does not create a transaction: the actual expense is
 * recorded in Transactions, so the ledger stays under the user's control.
 */

export type RecurringActionResult =
  | { ok: true }
  | {
      ok: false;
      error?: string;
      fieldErrors?: Partial<Record<keyof RecurringPaymentFormInput, string>>;
    };

type FieldName = keyof RecurringPaymentFormInput;

async function resolveCategoryId(
  userId: string,
  rawCategoryId: string | undefined,
): Promise<{ categoryId: string | null } | { error: string }> {
  const categoryId = rawCategoryId?.trim();

  if (!categoryId) {
    return { categoryId: null };
  }

  const category = await prisma.category.findFirst({
    where: { id: categoryId, userId, type: "EXPENSE" },
    select: { id: true },
  });

  return category
    ? { categoryId: category.id }
    : { error: "Choose one of your expense categories" };
}

function revalidateRecurring() {
  revalidatePath("/recurring");
}

export async function createRecurringPaymentAction(
  input: RecurringPaymentFormInput,
): Promise<RecurringActionResult> {
  const user = await requireUser();
  const parsed = recurringPaymentFormSchema.safeParse(input);

  if (!parsed.success) {
    return { ok: false, fieldErrors: firstFieldError<FieldName>(parsed.error.issues) };
  }

  const category = await resolveCategoryId(user.id, parsed.data.categoryId);

  if ("error" in category) {
    return { ok: false, fieldErrors: { categoryId: category.error } };
  }

  await prisma.recurringPayment.create({
    data: {
      userId: user.id,
      name: parsed.data.name.trim(),
      amount: parseAmount(parsed.data.amount),
      frequency: parsed.data.frequency,
      nextDueDate: parseISODate(parsed.data.nextDueDate),
      categoryId: category.categoryId,
    },
  });

  revalidateRecurring();
  return { ok: true };
}

export async function updateRecurringPaymentAction(
  id: string,
  input: RecurringPaymentFormInput,
): Promise<RecurringActionResult> {
  const user = await requireUser();

  if (typeof id !== "string" || id.length === 0) {
    return { ok: false, error: "Payment not found" };
  }

  const parsed = recurringPaymentFormSchema.safeParse(input);

  if (!parsed.success) {
    return { ok: false, fieldErrors: firstFieldError<FieldName>(parsed.error.issues) };
  }

  const category = await resolveCategoryId(user.id, parsed.data.categoryId);

  if ("error" in category) {
    return { ok: false, fieldErrors: { categoryId: category.error } };
  }

  const result = await prisma.recurringPayment.updateMany({
    where: { id, userId: user.id },
    data: {
      name: parsed.data.name.trim(),
      amount: parseAmount(parsed.data.amount),
      frequency: parsed.data.frequency,
      nextDueDate: parseISODate(parsed.data.nextDueDate),
      categoryId: category.categoryId,
    },
  });

  if (result.count === 0) {
    return { ok: false, error: "Payment not found" };
  }

  revalidateRecurring();
  return { ok: true };
}

export async function deleteRecurringPaymentAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const id = formData.get("id");

  if (typeof id !== "string" || id.length === 0) {
    return;
  }

  await prisma.recurringPayment.deleteMany({
    where: { id, userId: user.id },
  });

  revalidateRecurring();
}

export async function toggleRecurringPaymentAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const id = formData.get("id");
  const isActive = formData.get("active") === "true";

  if (typeof id !== "string" || id.length === 0) {
    return;
  }

  await prisma.recurringPayment.updateMany({
    where: { id, userId: user.id },
    data: { isActive },
  });

  revalidateRecurring();
}

export type MarkPaidResult = { ok: true } | { ok: false; error: string };

/**
 * Marks one occurrence as paid.
 *
 * When `recordExpense` is true, the matching expense is created in the same
 * database transaction, so the schedule and the ledger cannot drift apart. The
 * old due date is part of the update filter, so a double click cannot advance
 * two periods.
 */
export async function markRecurringPaymentPaidAction(input: {
  id: string;
  recordExpense: boolean;
  categoryId?: string;
}): Promise<MarkPaidResult> {
  const user = await requireUser();
  const { id, recordExpense, categoryId } = input;

  if (typeof id !== "string" || id.length === 0) {
    return { ok: false, error: "Payment not found" };
  }

  let resolvedCategoryId: string | null = null;

  if (recordExpense) {
    if (!categoryId) {
      return { ok: false, error: "Choose a category for the expense" };
    }

    const category = await prisma.category.findFirst({
      where: { id: categoryId, userId: user.id, type: "EXPENSE" },
      select: { id: true },
    });

    if (!category) {
      return { ok: false, error: "Choose one of your expense categories" };
    }

    resolvedCategoryId = category.id;
  }

  const result = await prisma.$transaction(async (tx) => {
    const payment = await tx.recurringPayment.findFirst({
      where: { id, userId: user.id },
      select: { nextDueDate: true, frequency: true, amount: true, name: true },
    });

    if (!payment) {
      return { ok: false as const, error: "Payment not found" };
    }

    const nextDueDate = advanceDueDate(payment.nextDueDate, payment.frequency);

    const updated = await tx.recurringPayment.updateMany({
      where: { id, userId: user.id, nextDueDate: payment.nextDueDate },
      data: { nextDueDate, lastPaidAt: new Date() },
    });

    if (updated.count === 0) {
      return { ok: false as const, error: "This payment was already updated" };
    }

    if (recordExpense && resolvedCategoryId) {
      await tx.transaction.create({
        data: {
          userId: user.id,
          categoryId: resolvedCategoryId,
          type: "EXPENSE",
          amount: payment.amount,
          date: payment.nextDueDate,
          description: payment.name,
        },
      });
    }

    return { ok: true as const };
  });

  if (result.ok) {
    revalidatePath("/recurring");
    revalidatePath("/dashboard");
    revalidatePath("/transactions");
    revalidatePath("/budgets");
  }

  return result;
}
