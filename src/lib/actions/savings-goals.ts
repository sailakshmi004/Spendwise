"use server";

import { revalidatePath } from "next/cache";

import { parseISODate } from "@/lib/dates";
import { parseAmount } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { firstFieldError } from "@/lib/validation-errors";
import {
  savingsGoalFormSchema,
  type SavingsGoalFormInput,
} from "@/lib/validations/savings-goal";

/**
 * Write-side operations for savings goals.
 *
 * The saved amount may exceed the target (over-saving is allowed); the database
 * only requires target > 0 and saved >= 0. Every write is scoped by the session
 * user.
 */

export type SavingsGoalActionResult =
  | { ok: true }
  | {
      ok: false;
      error?: string;
      fieldErrors?: Partial<Record<keyof SavingsGoalFormInput, string>>;
    };

function revalidateGoalViews() {
  revalidatePath("/goals");
  revalidatePath("/dashboard");
}

function toData(input: SavingsGoalFormInput) {
  return {
    name: input.name.trim(),
    targetAmount: parseAmount(input.targetAmount),
    savedAmount: parseAmount(input.savedAmount, { allowZero: true }),
    targetDate: parseISODate(input.targetDate),
  };
}

export async function createSavingsGoalAction(
  input: SavingsGoalFormInput,
): Promise<SavingsGoalActionResult> {
  const user = await requireUser();
  const parsed = savingsGoalFormSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      fieldErrors: firstFieldError<keyof SavingsGoalFormInput>(parsed.error.issues),
    };
  }

  await prisma.savingsGoal.create({
    data: { userId: user.id, ...toData(parsed.data) },
  });

  revalidateGoalViews();
  return { ok: true };
}

export async function updateSavingsGoalAction(
  id: string,
  input: SavingsGoalFormInput,
): Promise<SavingsGoalActionResult> {
  const user = await requireUser();

  if (typeof id !== "string" || id.length === 0) {
    return { ok: false, error: "Goal not found" };
  }

  const parsed = savingsGoalFormSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      fieldErrors: firstFieldError<keyof SavingsGoalFormInput>(parsed.error.issues),
    };
  }

  const result = await prisma.savingsGoal.updateMany({
    where: { id, userId: user.id },
    data: toData(parsed.data),
  });

  if (result.count === 0) {
    return { ok: false, error: "Goal not found" };
  }

  revalidateGoalViews();
  return { ok: true };
}

export async function deleteSavingsGoalAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const id = formData.get("id");

  if (typeof id !== "string" || id.length === 0) {
    return;
  }

  await prisma.savingsGoal.deleteMany({
    where: { id, userId: user.id },
  });

  revalidateGoalViews();
}
