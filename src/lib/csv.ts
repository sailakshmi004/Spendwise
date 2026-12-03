import { parseISODate } from "./dates";
import { validateAmountInput } from "./amount";

/**
 * CSV helpers shared by export and import. Pure and testable.
 *
 * Export writes ISO dates and plain decimal amounts so the file can be imported
 * again without transformation.
 */

const CSV_SPECIAL = /[",\r\n]/;

function escapeCsvCell(value: string): string {
  return CSV_SPECIAL.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

export function toCsv(headers: string[], rows: string[][]): string {
  const lines = [headers, ...rows].map((row) =>
    row.map((cell) => escapeCsvCell(cell ?? "")).join(","),
  );

  // CRLF keeps Excel on Windows happy.
  return `${lines.join("\r\n")}\r\n`;
}

/** Accepts YYYY-MM-DD and DD/MM/YYYY or DD-MM-YYYY. Returns ISO or null. */
export function parseCsvDate(raw: string): string | null {
  const value = raw.trim();

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    try {
      parseISODate(value);
      return value;
    } catch {
      return null;
    }
  }

  const match = value.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);

  if (!match) {
    return null;
  }

  const [, day, month, year] = match;
  const iso = `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;

  try {
    parseISODate(iso);
    return iso;
  } catch {
    return null;
  }
}

/**
 * Accepts "1250.50", "₹1,250.50", "1,250.50", "(500.00)".
 * Returns a signed decimal string ("-500.00") or null.
 */
export function parseCsvAmount(raw: string): string | null {
  let value = raw.trim();

  if (value === "") {
    return null;
  }

  let negative = false;

  if (value.startsWith("(") && value.endsWith(")")) {
    negative = true;
    value = value.slice(1, -1);
  }

  value = value.replace(/[₹$,\s]/g, "");

  if (value.startsWith("-")) {
    negative = true;
    value = value.slice(1);
  } else if (value.startsWith("+")) {
    value = value.slice(1);
  }

  if (validateAmountInput(value) !== null) {
    return null;
  }

  return negative ? `-${value}` : value;
}

/** Headers accepted by the importer, for the documentation and template. */
export const IMPORT_HEADERS = [
  "date",
  "amount",
  "description",
  "category",
  "type",
] as const;

export const IMPORT_TEMPLATE_CSV = `date,amount,description,category,type
2026-12-01,1250.50,Groceries for the week,Groceries,expense
2026-12-05,50000,Monthly salary,Salary,income
`;
