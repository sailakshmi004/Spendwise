import { Prisma } from "../generated/prisma/client";

/**
 * Money helpers.
 *
 * Rules:
 * - Amounts are Decimal in the database and in TypeScript.
 * - Strings are used at the UI/JSON boundary (form input, server action payload,
 *   client props). Never convert money to a float for arithmetic.
 * - `formatINR` is the only place a Number is used, and only for display.
 */

export const ZERO = new Prisma.Decimal(0);

/** Decimal(12, 2) allows 10 integer digits and 2 decimals. */
export const MAX_AMOUNT = new Prisma.Decimal("9999999999.99");

const AMOUNT_PATTERN = /^\d+(\.\d{1,2})?$/;

/**
 * Parses a user-supplied amount (e.g. "1250.50") into a Decimal.
 * Throws on anything that is not a positive amount within Decimal(12, 2).
 */
export function parseAmount(value: string): Prisma.Decimal {
  const trimmed = value.trim();

  if (!AMOUNT_PATTERN.test(trimmed)) {
    throw new Error("Amount must be a number with at most 2 decimal places");
  }

  const amount = new Prisma.Decimal(trimmed);

  if (amount.lte(0)) {
    throw new Error("Amount must be greater than zero");
  }

  if (amount.gt(MAX_AMOUNT)) {
    throw new Error("Amount is too large");
  }

  return amount;
}

/**
 * Serialises a Decimal for the client boundary. Decimal and Date objects cannot
 * be passed from Server Components to Client Components, so amounts always
 * cross that boundary as plain strings.
 */
export function toAmountString(value: Prisma.Decimal | null | undefined): string {
  return (value ?? ZERO).toFixed(2);
}

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Display only. Never use the result for further calculation. */
export function formatINR(value: string | Prisma.Decimal | null | undefined): string {
  const decimal =
    value === null || value === undefined
      ? ZERO
      : typeof value === "string"
        ? new Prisma.Decimal(value)
        : value;

  return inrFormatter.format(decimal.toNumber());
}
