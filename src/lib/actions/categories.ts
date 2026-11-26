"use server";

import { revalidatePath } from "next/cache";

import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { firstFieldError } from "@/lib/validation-errors";
import {
  categoryFormSchema,
  type CategoryFormInput,
} from "@/lib/validations/category";

/**
 * Category management.
 *
 * - Names are unique per user and type (checked case-insensitively, then backed
 *   by the database unique constraint).
 * - The type is fixed after creation: changing it would invalidate existing
 *   transactions, budgets and recurring payments.
 * - Deletion is refused while anything references the category. The UI surfaces
 *   this before the attempt; the foreign keys back it up.
 */

export type CategoryActionResult =
  | { ok: true }
  | {
      ok: false;
      error?: string;
      fieldErrors?: Partial<Record<keyof CategoryFormInput, string>>;
    };

const REVALIDATE_PATHS = [
  "/categories",
  "/transactions",
  "/budgets",
  "/recurring",
  "/dashboard",
] as const;

function revalidateCategoryViews() {
  for (const path of REVALIDATE_PATHS) {
    revalidatePath(path);
  }
}

function isUniqueViolation(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002"
  );
}

async function findDuplicateName(
  userId: string,
  type: "INCOME" | "EXPENSE",
  name: string,
  excludeId?: string,
): Promise<string | null> {
  const duplicate = await prisma.category.findFirst({
    where: {
      userId,
      type,
      name: { equals: name, mode: "insensitive" },
      ...(excludeId ? { NOT: { id: excludeId } } : {}),
    },
    select: { id: true },
  });

  return duplicate ? "A category with this name already exists" : null;
}

export async function createCategoryAction(
  input: CategoryFormInput,
): Promise<CategoryActionResult> {
  const user = await requireUser();
  const parsed = categoryFormSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      fieldErrors: firstFieldError<keyof CategoryFormInput>(parsed.error.issues),
    };
  }

  const name = parsed.data.name.trim();
  const duplicate = await findDuplicateName(user.id, parsed.data.type, name);

  if (duplicate) {
    return { ok: false, fieldErrors: { name: duplicate } };
  }

  try {
    await prisma.category.create({
      data: {
        userId: user.id,
        name,
        type: parsed.data.type,
        color: parsed.data.color?.trim() || null,
      },
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return {
        ok: false,
        fieldErrors: { name: "A category with this name already exists" },
      };
    }
    throw error;
  }

  revalidateCategoryViews();
  return { ok: true };
}

export async function updateCategoryAction(
  id: string,
  input: CategoryFormInput,
): Promise<CategoryActionResult> {
  const user = await requireUser();

  if (typeof id !== "string" || id.length === 0) {
    return { ok: false, error: "Category not found" };
  }

  const parsed = categoryFormSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      fieldErrors: firstFieldError<keyof CategoryFormInput>(parsed.error.issues),
    };
  }

  const existing = await prisma.category.findFirst({
    where: { id, userId: user.id },
    select: { type: true },
  });

  if (!existing) {
    return { ok: false, error: "Category not found" };
  }

  const name = parsed.data.name.trim();
  const duplicate = await findDuplicateName(user.id, existing.type, name, id);

  if (duplicate) {
    return { ok: false, fieldErrors: { name: duplicate } };
  }

  try {
    const result = await prisma.category.updateMany({
      where: { id, userId: user.id },
      data: { name, color: parsed.data.color?.trim() || null },
    });

    if (result.count === 0) {
      return { ok: false, error: "Category not found" };
    }
  } catch (error) {
    if (isUniqueViolation(error)) {
      return {
        ok: false,
        fieldErrors: { name: "A category with this name already exists" },
      };
    }
    throw error;
  }

  revalidateCategoryViews();
  return { ok: true };
}

export async function deleteCategoryAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const id = formData.get("id");

  if (typeof id !== "string" || id.length === 0) {
    return;
  }

  const [transactionCount, budgetCount, recurringCount] = await Promise.all([
    prisma.transaction.count({ where: { categoryId: id, userId: user.id } }),
    prisma.budget.count({ where: { categoryId: id, userId: user.id } }),
    prisma.recurringPayment.count({ where: { categoryId: id, userId: user.id } }),
  ]);

  if (transactionCount + budgetCount + recurringCount > 0) {
    // The UI disables delete for used categories; this is the server-side guard.
    return;
  }

  try {
    await prisma.category.deleteMany({ where: { id, userId: user.id } });
  } catch (error) {
    // A reference was created between the counts and the delete. The foreign
    // key did its job; nothing to report.
    if (
      !(error instanceof Prisma.PrismaClientKnownRequestError) ||
      error.code !== "P2003"
    ) {
      throw error;
    }
  }

  revalidateCategoryViews();
}
