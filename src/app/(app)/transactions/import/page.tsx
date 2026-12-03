import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/shared/page-header";
import { CsvImportForm } from "@/components/transactions/csv-import-form";
import { Button } from "@/components/ui/button";
import {
  getExpenseCategoryOptions,
  getIncomeCategoryOptions,
} from "@/lib/queries/categories";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Import transactions · SpendWise",
};

export const instant = false;

export default async function ImportTransactionsPage() {
  const user = await requireUser();
  const [expenseCategories, incomeCategories] = await Promise.all([
    getExpenseCategoryOptions(user.id),
    getIncomeCategoryOptions(user.id),
  ]);

  return (
    <>
      <PageHeader
        title="Import transactions"
        description="Upload a CSV file, check the preview, then import."
        actions={
          <Button asChild variant="outline">
            <Link href="/transactions">
              <ArrowLeft className="size-4" aria-hidden="true" />
              Back to transactions
            </Link>
          </Button>
        }
      />

      <CsvImportForm
        expenseCategories={expenseCategories}
        incomeCategories={incomeCategories}
      />
    </>
  );
}
