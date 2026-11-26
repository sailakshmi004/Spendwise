"use server";

import { revalidatePath } from "next/cache";

import { parseISODate } from "@/lib/dates";
import { parseAmount } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { firstFieldError } from "@/lib/validation-errors";
import {
  transactionFormSchema,
  type TransactionFormInput,
} from "@/lib/validations/transaction";

/**
 * Write-side operations for transactions.
 *
 * Every action:
 * 1. derives the user from the verified session (`requireUser`),
 * 2. re-validates the payload on the server,
 * 3. scopes every query by `userId`,
 * 4. verifies the category belongs to that user and matches the type.
 *
 * A user id supplied by the client is never used.
 */

export type TransactionActionResult =
  | { ok: true }
  | {
      ok: false;
      error?: string;
      fieldErrors?: Partial<Record<keyof TransactionFormInput, string>>;
    };

type FieldName = keyof TransactionFormInput;

async function checkCategory(
  userId: string,
  categoryId: string,
  type: TransactionFormInput["type"],
): Promise<string | null> {
  const category = await prisma.category.findFirst({
    where: { id: categoryId, userId },
    select: { type: true },
  });

  if (!category) {
    return "Choose one of your categories";
  }

  if (category.type !== type) {
    return "This category does not match the transaction type";
  }

  return null;
}

function revalidateTransactionViews() {
  revalidatePath("/transactions");
  revalidatePath("/dashboard");
}

export async function createTransactionAction(
  input: TransactionFormInput,
): Promise<TransactionActionResult> {
  const user = await requireUser();
  const parsed = transactionFormSchema.safeParse(input);

  if (!parsed.success) {
    return { ok: false, fieldErrors: firstFieldError<FieldName>(parsed.error.issues) };
  }

  const { type, amount, categoryId, date, description } = parsed.data;

  const categoryError = await checkCategory(user.id, categoryId, type);
  if (categoryError) {
    return { ok: false, fieldErrors: { categoryId: categoryError } };
  }

  await prisma.transaction.create({
    data: {
      userId: user.id,
      categoryId,
      type,
      amount: parseAmount(amount),
      date: parseISODate(date),
      description: description?.trim() ? description.trim() : null,
    },
  });

  revalidateTransactionViews();
  return { ok: true };
}

export async function updateTransactionAction(
  id: string,
  input: TransactionFormInput,
): Promise<TransactionActionResult> {
  const user = await requireUser();

  if (typeof id !== "string" || id.length === 0) {
    return { ok: false, error: "Transaction not found" };
  }

  const parsed = transactionFormSchema.safeParse(input);

  if (!parsed.success) {
    return { ok: false, fieldErrors: firstFieldError<FieldName>(parsed.error.issues) };
  }

  const { type, amount, categoryId, date, description } = parsed.data;

  const categoryError = await checkCategory(user.id, categoryId, type);
  if (categoryError) {
    return { ok: false, fieldErrors: { categoryId: categoryError } };
  }

  // updateMany keeps the ownership check inside the same statement.
  const result = await prisma.transaction.updateMany({
    where: { id, userId: user.id },
    data: {
      categoryId,
      type,
      amount: parseAmount(amount),
      date: parseISODate(date),
      description: description?.trim() ? description.trim() : null,
    },
  });

  if (result.count === 0) {
    return { ok: false, error: "Transaction not found" };
  }

  revalidateTransactionViews();
  return { ok: true };
}

export async function deleteTransactionAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const id = formData.get("id");

  if (typeof id !== "string" || id.length === 0) {
    return;
  }

  await prisma.transaction.deleteMany({
    where: { id, userId: user.id },
  });

  revalidateTransactionViews();
}
