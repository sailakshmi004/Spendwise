/**
 * Maps Better Auth error codes (returned in `?error=`) to human messages.
 * Pure so it can be used by Server Components and tested directly.
 */
export function googleSignInErrorMessage(
  code: string | null | undefined,
): string | null {
  if (!code) {
    return null;
  }

  const normalized = code.toLowerCase();

  if (normalized.includes("link")) {
    return "This email already has a password account. Sign in with your password, then link Google from your account.";
  }

  if (normalized.includes("access_denied")) {
    return "Google sign-in was cancelled.";
  }

  if (normalized.includes("state")) {
    return "The sign-in link expired. Please try again.";
  }

  if (normalized.includes("email")) {
    return "Google did not share an email address for this account.";
  }

  return "Google sign-in failed. Please try again.";
}

/** Maps connection (account linking) errors shown on /settings. */
export function accountLinkErrorMessage(
  code: string | null | undefined,
): string | null {
  if (!code) {
    return null;
  }

  const normalized = code.toLowerCase();

  if (normalized.includes("different_user") || normalized.includes("already_linked")) {
    return "This Google account is already connected to a different SpendWise user.";
  }

  if (normalized.includes("access_denied")) {
    return "Connecting Google was cancelled.";
  }

  if (normalized.includes("state")) {
    return "The connection link expired. Please try again.";
  }

  return "Could not connect Google. Please try again.";
}
