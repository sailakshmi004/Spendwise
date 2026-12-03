"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";

import { canUnlinkAccount } from "@/lib/account-linking";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

/**
 * Disconnects one sign-in method from the current account.
 *
 * Guards: the account must belong to the user, and at least one sign-in method
 * must remain. Better Auth enforces the second rule too, but checking first
 * lets the UI explain it and keeps the action safe.
 */
export async function unlinkAccountAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const accountId = formData.get("accountId");

  if (typeof accountId !== "string" || accountId.length === 0) {
    return;
  }

  const accounts = await prisma.account.findMany({
    where: { userId: user.id },
    select: { id: true },
  });

  const check = canUnlinkAccount(
    accounts.map((account) => account.id),
    accountId,
  );

  if (!check.allowed) {
    return;
  }

  try {
    await auth.api.unlinkAccount({
      body: { accountId },
      headers: await headers(),
    });
  } catch {
    // Better Auth also refuses the last account; the page reflects the real
    // state after revalidation, so there is nothing extra to report.
  }

  revalidatePath("/settings");
}
