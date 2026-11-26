/**
 * Formatting helpers that are safe in Client Components (no Prisma, no server
 * imports). Money is still handled as Decimal on the server; these functions
 * only turn already-computed values into display strings.
 */

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatINRNumber(value: number): string {
  return inrFormatter.format(value);
}

const compactFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  notation: "compact",
  maximumFractionDigits: 1,
});

/** "₹50K" for axis ticks. */
export function formatINRCompact(value: number): string {
  return compactFormatter.format(value);
}
