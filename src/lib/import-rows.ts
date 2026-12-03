import { validateAmountInput } from "./amount";
import { parseCsvAmount, parseCsvDate } from "./csv";

/**
 * Normalises parsed CSV rows before they reach the database. Pure so the
 * mapping rules are unit-tested without a server or a file.
 */

export type RawImportRow = {
  date: string;
  /** Absolute or signed amount; the sign is ignored because `type` decides. */
  amount: string;
  type: "INCOME" | "EXPENSE";
  description?: string;
  categoryName?: string;
};

export type NormalizedImportRow = {
  date: string;
  /** Absolute amount, two decimals. */
  amount: string;
  type: "INCOME" | "EXPENSE";
  description: string | null;
  categoryName: string | null;
};

export const IMPORT_DESCRIPTION_MAX = 200;

/** Ensures two decimals so duplicate keys match stored values ("1500" → "1500.00"). */
function toTwoDecimals(value: string): string {
  const [whole, fraction = ""] = value.split(".");
  return `${whole}.${(fraction + "00").slice(0, 2)}`;
}

export function normalizeImportRows(rows: RawImportRow[]): {
  rows: NormalizedImportRow[];
  invalid: number;
} {
  const normalized: NormalizedImportRow[] = [];
  let invalid = 0;

  for (const row of rows) {
    const date = parseCsvDate(row.date ?? "");
    const amount = parseCsvAmount(row.amount ?? "");

    if (!date || !amount) {
      invalid += 1;
      continue;
    }

    // The sign is not trusted: debit/credit information is carried by `type`.
    const absolute = amount.replace(/^-/, "");

    if (validateAmountInput(absolute) !== null) {
      invalid += 1;
      continue;
    }

    const description = row.description?.trim().slice(0, IMPORT_DESCRIPTION_MAX) ?? "";
    const categoryName = row.categoryName?.trim() ?? "";

    normalized.push({
      date,
      amount: toTwoDecimals(absolute),
      type: row.type,
      description: description === "" ? null : description,
      categoryName: categoryName === "" ? null : categoryName,
    });
  }

  return { rows: normalized, invalid };
}
