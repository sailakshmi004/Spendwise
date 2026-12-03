/**
 * Guards for connected sign-in methods. Pure, so the rules are unit-tested
 * independently of the server action that applies them.
 */

export type UnlinkCheck =
  | { allowed: true }
  | { allowed: false; reason: string };

/**
 * A user must keep at least one way to sign in, and may only remove an account
 * that belongs to them.
 */
export function canUnlinkAccount(
  ownedAccountIds: string[],
  accountId: string,
): UnlinkCheck {
  if (!ownedAccountIds.includes(accountId)) {
    return { allowed: false, reason: "Account not found" };
  }

  if (ownedAccountIds.length <= 1) {
    return {
      allowed: false,
      reason: "Keep at least one sign-in method connected",
    };
  }

  return { allowed: true };
}
