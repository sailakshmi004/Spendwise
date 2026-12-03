"use client";

import { Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import Papa from "papaparse";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { importTransactionsAction } from "@/lib/actions/transaction-import";
import { IMPORT_TEMPLATE_CSV, parseCsvAmount, parseCsvDate } from "@/lib/csv";
import { formatINRNumber } from "@/lib/format";
import type { SimpleCategoryOption } from "@/lib/queries/categories";

type ImportType = "INCOME" | "EXPENSE";

type ParsedRow = {
  line: number;
  date: string | null;
  amount: string | null;
  type: ImportType | null;
  description: string;
  categoryName: string;
  error: string | null;
};

const FIELD_ALIASES = {
  date: ["date", "transactiondate", "valuedate", "txndate", "posteddate"],
  amount: ["amount", "value", "transactionamount"],
  debit: ["debit", "withdrawal", "withdrawalamount", "debitamount", "paidout"],
  credit: ["credit", "deposit", "depositamount", "creditamount", "paidin"],
  description: [
    "description",
    "narration",
    "details",
    "note",
    "remarks",
    "particulars",
    "memo",
  ],
  category: ["category", "categoryname"],
  type: ["type", "transactiontype", "drcr"],
} as const;

function normalizeHeader(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function buildFieldMap(fields: string[]): Map<string, string> {
  const map = new Map<string, string>();

  for (const field of fields) {
    const key = normalizeHeader(field);
    if (!map.has(key)) {
      map.set(key, field);
    }
  }

  return map;
}

function pick(
  row: Record<string, string>,
  fieldMap: Map<string, string>,
  aliases: readonly string[],
): string {
  for (const alias of aliases) {
    const field = fieldMap.get(alias);
    if (!field) continue;
    const value = row[field];
    if (value != null && String(value).trim() !== "") {
      return String(value).trim();
    }
  }
  return "";
}

function buildRows(
  rows: Record<string, string>[],
  fieldMap: Map<string, string>,
): ParsedRow[] {
  return rows.map((row, index) => {
    const date = parseCsvDate(pick(row, fieldMap, FIELD_ALIASES.date));
    const description = pick(row, fieldMap, FIELD_ALIASES.description);
    const categoryName = pick(row, fieldMap, FIELD_ALIASES.category);

    const amountRaw = pick(row, fieldMap, FIELD_ALIASES.amount);
    const debitRaw = pick(row, fieldMap, FIELD_ALIASES.debit);
    const creditRaw = pick(row, fieldMap, FIELD_ALIASES.credit);
    const typeRaw = pick(row, fieldMap, FIELD_ALIASES.type).toLowerCase();

    let amount: string | null = null;
    let type: ImportType | null = null;

    if (amountRaw) {
      const signed = parseCsvAmount(amountRaw);

      if (signed) {
        amount = signed.replace(/^-/, "");

        if (/inc|credit|cr/.test(typeRaw)) {
          type = "INCOME";
        } else if (/exp|debit|dr/.test(typeRaw)) {
          type = "EXPENSE";
        } else {
          type = signed.startsWith("-") ? "EXPENSE" : "INCOME";
        }
      }
    } else if (debitRaw || creditRaw) {
      const debit = debitRaw ? parseCsvAmount(debitRaw) : null;
      const credit = creditRaw ? parseCsvAmount(creditRaw) : null;

      if (debit && !debit.startsWith("-")) {
        amount = debit;
        type = "EXPENSE";
      } else if (credit && !credit.startsWith("-")) {
        amount = credit;
        type = "INCOME";
      }
    }

    let error: string | null = null;

    if (!date) {
      error = "Invalid or missing date";
    } else if (!amount) {
      error = "Invalid or missing amount";
    } else if (!type) {
      error = "Could not tell income from expense";
    }

    return {
      line: index + 2,
      date,
      amount,
      type,
      description,
      categoryName,
      error,
    };
  });
}

export function CsvImportForm({
  expenseCategories,
  incomeCategories,
}: {
  expenseCategories: SimpleCategoryOption[];
  incomeCategories: SimpleCategoryOption[];
}) {
  const router = useRouter();
  const [rows, setRows] = useState<ParsedRow[]>([]);
  const [fileName, setFileName] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [expenseCategoryId, setExpenseCategoryId] = useState("");
  const [incomeCategoryId, setIncomeCategoryId] = useState("");
  const [isPending, startTransition] = useTransition();

  const validRows = rows.filter(
    (row) => !row.error && row.date && row.amount && row.type,
  );
  const invalidCount = rows.length - validRows.length;
  const needsExpense = validRows.some((row) => row.type === "EXPENSE");
  const needsIncome = validRows.some((row) => row.type === "INCOME");
  const preview = rows.slice(0, 20);

  function resetFileState() {
    setRows([]);
    setFileName(null);
    setFileError(null);
    setFormError(null);
  }

  function handleFile(file: File) {
    resetFileState();
    setIsParsing(true);

    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: "greedy",
      complete: (result) => {
        const fields = (result.meta.fields ?? []).filter(
          (field): field is string => Boolean(field),
        );
        const fieldMap = buildFieldMap(fields);

        const hasDate = FIELD_ALIASES.date.some((alias) => fieldMap.has(alias));
        const hasAmount =
          FIELD_ALIASES.amount.some((alias) => fieldMap.has(alias)) ||
          FIELD_ALIASES.debit.some((alias) => fieldMap.has(alias)) ||
          FIELD_ALIASES.credit.some((alias) => fieldMap.has(alias));

        if (!hasDate || !hasAmount) {
          setFileError(
            "Could not find date and amount columns. Download the template to see the expected headers.",
          );
          setIsParsing(false);
          return;
        }

        setRows(buildRows(result.data, fieldMap));
        setFileName(file.name);
        setIsParsing(false);
      },
      error: () => {
        setFileError("Could not read the file. Make sure it is a valid CSV.");
        setIsParsing(false);
      },
    });
  }

  function downloadTemplate() {
    const blob = new Blob([IMPORT_TEMPLATE_CSV], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "spendwise-import-template.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  function handleImport() {
    setFormError(null);

    if (validRows.length === 0) {
      setFormError("No valid rows to import.");
      return;
    }

    if (needsExpense && !expenseCategoryId) {
      setFormError("Choose a default expense category.");
      return;
    }

    if (needsIncome && !incomeCategoryId) {
      setFormError("Choose a default income category.");
      return;
    }

    startTransition(async () => {
      const result = await importTransactionsAction({
        expenseCategoryId: expenseCategoryId || undefined,
        incomeCategoryId: incomeCategoryId || undefined,
        rows: validRows.map((row) => ({
          date: row.date as string,
          amount: row.amount as string,
          type: row.type as ImportType,
          description: row.description,
          categoryName: row.categoryName,
        })),
      });

      if (!result.ok) {
        setFormError(result.error);
        return;
      }

      const parts = [
        `Imported ${result.imported} transaction${result.imported === 1 ? "" : "s"}`,
      ];

      if (result.duplicates > 0) {
        parts.push(`${result.duplicates} duplicate${result.duplicates === 1 ? "" : "s"} skipped`);
      }
      const invalidSkipped = invalidCount + result.invalid;
      if (invalidSkipped > 0) {
        parts.push(
          `${invalidSkipped} invalid row${invalidSkipped === 1 ? "" : "s"} skipped`,
        );
      }

      toast.success(`${parts.join(", ")}.`);
      router.push("/transactions");
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <section className="rounded-xl border bg-background p-4">
        <h2 className="text-sm font-semibold">1. Choose a file</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          CSV with a header row. Accepts <code>date</code>,{" "}
          <code>amount</code> (or <code>debit</code>/<code>credit</code>), and
          optional <code>description</code>, <code>category</code>,{" "}
          <code>type</code>. Dates can be YYYY-MM-DD or DD/MM/YYYY.
        </p>

        <div className="mt-3 flex flex-wrap items-end gap-2">
          <div className="space-y-1.5">
            <Label htmlFor="csv-file">CSV file</Label>
            <Input
              id="csv-file"
              type="file"
              accept=".csv,text/csv"
              className="max-w-sm"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) {
                  handleFile(file);
                }
              }}
            />
          </div>
          <Button type="button" variant="outline" onClick={downloadTemplate}>
            Download template
          </Button>
        </div>

        {isParsing ? (
          <p className="mt-3 text-sm text-muted-foreground">Reading file…</p>
        ) : null}

        {fileError ? (
          <Alert variant="destructive" className="mt-3">
            <AlertDescription>{fileError}</AlertDescription>
          </Alert>
        ) : null}

        {fileName && rows.length > 0 ? (
          <p className="mt-3 text-sm">
            <span className="font-medium">{fileName}</span> · {rows.length} rows ·{" "}
            {validRows.length} ready · {invalidCount} with problems
          </p>
        ) : null}
      </section>

      {rows.length > 0 ? (
        <section className="rounded-xl border bg-background p-4">
          <h2 className="text-sm font-semibold">2. Preview</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Showing the first {preview.length} of {rows.length} rows. Rows with
            problems are skipped.
          </p>

          <div className="mt-3 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">Line</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {preview.map((row) => (
                  <TableRow key={row.line}>
                    <TableCell className="text-xs text-muted-foreground">
                      {row.line}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm">
                      {row.date ?? "—"}
                    </TableCell>
                    <TableCell className="text-sm">
                      {row.type === "INCOME"
                        ? "Income"
                        : row.type === "EXPENSE"
                          ? "Expense"
                          : "—"}
                    </TableCell>
                    <TableCell className="text-right text-sm tabular-nums">
                      {row.amount ? formatINRNumber(Number(row.amount)) : "—"}
                    </TableCell>
                    <TableCell className="max-w-56 truncate text-sm">
                      {row.description || "—"}
                    </TableCell>
                    <TableCell className="text-sm">
                      {row.categoryName || "Default"}
                    </TableCell>
                    <TableCell className="text-xs">
                      {row.error ? (
                        <span className="text-destructive">{row.error}</span>
                      ) : (
                        <span className="text-muted-foreground">Ready</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </section>
      ) : null}

      {rows.length > 0 ? (
        <section className="rounded-xl border bg-background p-4">
          <h2 className="text-sm font-semibold">3. Default categories</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Used when a row has no category, or its category name does not match
            one of yours.
          </p>

          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="import-expense-category">
                Default expense category
                {needsExpense ? <span className="text-destructive"> *</span> : null}
              </Label>
              <NativeSelect
                id="import-expense-category"
                className="w-full"
                value={expenseCategoryId}
                onChange={(event) => setExpenseCategoryId(event.target.value)}
                disabled={!needsExpense}
              >
                <NativeSelectOption value="">Select a category</NativeSelectOption>
                {expenseCategories.map((category) => (
                  <NativeSelectOption key={category.id} value={category.id}>
                    {category.name}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="import-income-category">
                Default income category
                {needsIncome ? <span className="text-destructive"> *</span> : null}
              </Label>
              <NativeSelect
                id="import-income-category"
                className="w-full"
                value={incomeCategoryId}
                onChange={(event) => setIncomeCategoryId(event.target.value)}
                disabled={!needsIncome}
              >
                <NativeSelectOption value="">Select a category</NativeSelectOption>
                {incomeCategories.map((category) => (
                  <NativeSelectOption key={category.id} value={category.id}>
                    {category.name}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </div>
          </div>

          {formError ? (
            <Alert variant="destructive" className="mt-3">
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          ) : null}

          <div className="mt-4 flex items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">
              Duplicate rows (same date, amount, category and description) are
              skipped automatically.
            </p>
            <Button
              type="button"
              onClick={handleImport}
              disabled={isPending || validRows.length === 0}
            >
              <Upload className="size-4" aria-hidden="true" />
              {isPending
                ? "Importing…"
                : `Import ${validRows.length} transaction${validRows.length === 1 ? "" : "s"}`}
            </Button>
          </div>
        </section>
      ) : null}
    </div>
  );
}
