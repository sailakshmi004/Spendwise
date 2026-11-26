/**
 * Amount rules shared by client-side forms and server-side actions.
 *
 * This module is deliberately free of Prisma imports so it can be bundled into
 * Client Components. Decimal conversion lives in `money.ts` (server-side).
 */

/** Up to 10 integer digits and 2 decimals: the range of Decimal(12, 2). */
export const MAX_AMOUNT_STRING = "9999999999.99";

const AMOUNT_PATTERN = /^\d+(\.\d{1,2})?$/;
const ZERO_PATTERN = /^0+(\.0{1,2})?$/;
const MAX_INTEGER_DIGITS = 10;

type AmountOptions = {
  /** Saved amounts may start at zero; transactions and budgets may not. */
  allowZero?: boolean;
};

/** Returns an error message, or null when the amount is valid. */
export function validateAmountInput(
  raw: string,
  options: AmountOptions = {},
): string | null {
  const value = raw.trim();

  if (value === "") {
    return "Amount is required";
  }

  if (!AMOUNT_PATTERN.test(value)) {
    return "Use digits only, with at most 2 decimal places";
  }

  const integerPart = value.split(".")[0].replace(/^0+/, "");

  if (integerPart.length > MAX_INTEGER_DIGITS) {
    return "Amount is too large";
  }

  if (!options.allowZero && ZERO_PATTERN.test(value)) {
    return "Amount must be greater than zero";
  }

  return null;
}
