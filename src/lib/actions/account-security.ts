"use server";

import { APIError } from "better-auth/api";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import { requireUser } from "@/lib/session";
import { firstFieldError } from "@/lib/validation-errors";
import {
  changePasswordSchema,
  setPasswordSchema,
  type ChangePasswordInput,
  type SetPasswordInput,
} from "@/lib/validations/password";

/**
 * Password management for the signed-in user.
 *
 * `setPassword` is for accounts created through Google (no credential row yet).
 * `changePassword` revokes other sessions, so a password change also signs out
 * devices that used the old password.
 */

export type SecurityActionResult =
  | { ok: true }
  | {
      ok: false;
      error?: string;
      fieldErrors?: Partial<Record<string, string>>;
    };

function apiErrorCode(error: unknown): string | null {
  if (!(error instanceof APIError)) {
    return null;
  }

  const body: unknown = error.body;
  if (body && typeof body === "object" && "code" in body) {
    const code = body.code;
    return typeof code === "string" ? code : null;
  }

  return null;
}

function passwordErrorMessage(error: unknown): string {
  const code = apiErrorCode(error);

  if (code === "PASSWORD_ALREADY_SET") {
    return "A password is already set for this account.";
  }

  if (code === "INVALID_PASSWORD") {
    return "Your current password is incorrect.";
  }

  if (code === "PASSWORD_TOO_SHORT") {
    return "Password must be at least 8 characters.";
  }

  if (code === "PASSWORD_TOO_LONG") {
    return "Password must be at most 128 characters.";
  }

  return "Could not update the password. Please try again.";
}

export async function setPasswordAction(
  input: SetPasswordInput,
): Promise<SecurityActionResult> {
  await requireUser();

  const parsed = setPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      fieldErrors: firstFieldError(parsed.error.issues),
    };
  }

  try {
    await auth.api.setPassword({
      body: { newPassword: parsed.data.newPassword },
      headers: await headers(),
    });
  } catch (error) {
    return { ok: false, error: passwordErrorMessage(error) };
  }

  revalidatePath("/settings");
  return { ok: true };
}

export async function changePasswordAction(
  input: ChangePasswordInput,
): Promise<SecurityActionResult> {
  await requireUser();

  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      fieldErrors: firstFieldError(parsed.error.issues),
    };
  }

  try {
    await auth.api.changePassword({
      body: {
        currentPassword: parsed.data.currentPassword,
        newPassword: parsed.data.newPassword,
        revokeOtherSessions: true,
      },
      headers: await headers(),
    });
  } catch (error) {
    return { ok: false, error: passwordErrorMessage(error) };
  }

  revalidatePath("/settings");
  return { ok: true };
}

export async function revokeOtherSessionsAction(): Promise<SecurityActionResult> {
  await requireUser();

  try {
    await auth.api.revokeOtherSessions({ headers: await headers() });
  } catch {
    return { ok: false, error: "Could not sign out other sessions." };
  }

  return { ok: true };
}
