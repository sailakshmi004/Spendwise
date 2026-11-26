"use server";

import { APIError } from "better-auth/api";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import {
  signInSchema,
  signUpSchema,
  type SignInInput,
  type SignUpInput,
} from "@/lib/validations/auth";

type FieldName = "name" | "email" | "password" | "confirmPassword";

export type AuthResult = {
  error?: string;
  fieldErrors?: Partial<Record<FieldName, string>>;
};

function collectFieldErrors(
  issues: readonly { path: PropertyKey[]; message: string }[],
): AuthResult["fieldErrors"] {
  const fieldErrors: Partial<Record<FieldName, string>> = {};

  for (const issue of issues) {
    const key = issue.path[0];
    if (typeof key === "string" && !(key in fieldErrors)) {
      fieldErrors[key as FieldName] = issue.message;
    }
  }

  return fieldErrors;
}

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

/**
 * Server actions for auth.
 *
 * The same Zod schemas validate the form on the client and here, so a crafted
 * request cannot skip validation. The session cookie is written by Better Auth's
 * `nextCookies()` plugin; we never handle passwords or tokens ourselves.
 */

export async function signUpAction(input: SignUpInput): Promise<AuthResult> {
  const parsed = signUpSchema.safeParse(input);

  if (!parsed.success) {
    return { fieldErrors: collectFieldErrors(parsed.error.issues) };
  }

  const { name, email, password } = parsed.data;

  try {
    await auth.api.signUpEmail({
      body: { name, email: email.toLowerCase(), password },
      headers: await headers(),
    });
  } catch (error) {
    switch (apiErrorCode(error)) {
      case "USER_ALREADY_EXISTS":
        return { error: "An account with this email already exists." };
      case "PASSWORD_TOO_SHORT":
        return { fieldErrors: { password: "Password must be at least 8 characters" } };
      case "PASSWORD_TOO_LONG":
        return { fieldErrors: { password: "Password must be at most 128 characters" } };
      default:
        if (error instanceof APIError && error.status === 429) {
          return { error: "Too many attempts. Please try again shortly." };
        }
        return { error: "Could not create your account. Please try again." };
    }
  }

  redirect("/dashboard");
}

export async function signInAction(input: SignInInput): Promise<AuthResult> {
  const parsed = signInSchema.safeParse(input);

  if (!parsed.success) {
    return { fieldErrors: collectFieldErrors(parsed.error.issues) };
  }

  try {
    await auth.api.signInEmail({
      body: {
        email: parsed.data.email.toLowerCase(),
        password: parsed.data.password,
      },
      headers: await headers(),
    });
  } catch (error) {
    if (apiErrorCode(error) === "INVALID_EMAIL_OR_PASSWORD") {
      return { error: "Invalid email or password." };
    }
    if (error instanceof APIError && error.status === 429) {
      return { error: "Too many attempts. Please try again shortly." };
    }
    return { error: "Could not sign you in. Please try again." };
  }

  redirect("/dashboard");
}

export async function signOutAction(): Promise<void> {
  try {
    await auth.api.signOut({ headers: await headers() });
  } catch {
    // Session already expired or revoked: still send the user to sign-in.
  }

  redirect("/sign-in");
}
