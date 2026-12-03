import { ArrowLeftRight, Plus, SearchX } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { TransactionFiltersForm } from "@/components/transactions/transaction-filters";
import { TransactionFormDialog } from "@/components/transactions/transaction-form-dialog";
import { TransactionList } from "@/components/transactions/transaction-list";
import { TransactionSummaryCards } from "@/components/transactions/transaction-summary";
import { Button } from "@/components/ui/button";
import { getCategoryOptions, getTransactionSummary, getTransactions } from "@/lib/queries/transactions";
import { hasActiveFilters, parseTransactionFilters } from "@/lib/transaction-filters";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Transactions · SpendWise",
};

export const instant = false;

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const user = await requireUser();
  const filters = parseTransactionFilters(await searchParams);

  const [categories, list, summary] = await Promise.all([
    getCategoryOptions(user.id),
    getTransactions(user.id, filters),
    getTransactionSummary(user.id, filters),
  ]);

  const filtersActive = hasActiveFilters(filters);

  const exportParams = new URLSearchParams();
  if (filters.q) exportParams.set("q", filters.q);
  if (filters.type) exportParams.set("type", filters.type);
  if (filters.categoryId) exportParams.set("categoryId", filters.categoryId);
  if (filters.month) exportParams.set("month", filters.month);
  const exportQuery = exportParams.toString();
  const exportHref = `/api/transactions/export${exportQuery ? `?${exportQuery}` : ""}`;

  const addButton = (
    <TransactionFormDialog
      categories={categories}
      trigger={
        <Button>
          <Plus className="size-4" aria-hidden="true" />
          Add transaction
        </Button>
      }
    />
  );

  return (
    <>
      <PageHeader
        title="Transactions"
        description="Every income and expense you record, newest first."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline">
              <a href={exportHref} download>
                Export CSV
              </a>
            </Button>
            <Button asChild variant="outline">
              <Link href="/transactions/import">Import CSV</Link>
            </Button>
            {addButton}
          </div>
        }
      />

      <div className="space-y-4">
        <TransactionFiltersForm filters={filters} categories={categories} />
        <TransactionSummaryCards summary={summary} />

        {list.items.length === 0 ? (
          filtersActive ? (
            <EmptyState
              icon={SearchX}
              title="No matching transactions"
              description="Try a different search or clear the filters."
              action={
                <Button asChild variant="outline">
                  <Link href="/transactions">Clear filters</Link>
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={ArrowLeftRight}
              title="No transactions yet"
              description="Add your first income or expense to start tracking."
              action={addButton}
            />
          )
        ) : (
          <>
            <TransactionList items={list.items} categories={categories} />
            {list.limited ? (
              <p className="text-xs text-muted-foreground">
                Showing the latest {list.items.length} of {list.total} transactions.
                Narrow the filters to see more.
              </p>
            ) : null}
          </>
        )}
      </div>
    </>
  );
}
