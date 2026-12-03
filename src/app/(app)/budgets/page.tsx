import { PiggyBank, Plus } from "lucide-react";
import type { Metadata } from "next";

import { BudgetFormDialog } from "@/components/budgets/budget-form-dialog";
import { CopyBudgetsButton } from "@/components/budgets/copy-budgets-button";
import { BudgetList } from "@/components/budgets/budget-list";
import { EmptyState } from "@/components/shared/empty-state";
import { MonthPicker } from "@/components/shared/month-picker";
import { PageHeader } from "@/components/shared/page-header";
import { SummaryCards, type SummaryItem } from "@/components/shared/summary-cards";
import { Button } from "@/components/ui/button";
import {
  formatMonthLabel,
  previousMonths,
  resolveMonthParam,
} from "@/lib/dates";
import { summarizeBudgets } from "@/lib/budget";
import { getBudgetsWithSpending } from "@/lib/queries/budgets";
import { getExpenseCategoryOptions } from "@/lib/queries/categories";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Budgets · SpendWise",
};

export const instant = false;

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function BudgetsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const user = await requireUser();
  const month = resolveMonthParam((await searchParams).month);

  const [categories, items] = await Promise.all([
    getExpenseCategoryOptions(user.id),
    getBudgetsWithSpending(user.id, month),
  ]);

  const totals = summarizeBudgets(items);
  const monthLabel = formatMonthLabel(month);
  const [sourceMonth] = previousMonths(month, 2);

  const addButton = (
    <BudgetFormDialog
      categories={categories}
      month={month}
      trigger={
        <Button>
          <Plus className="size-4" aria-hidden="true" />
          Add budget
        </Button>
      }
    />
  );

  const summaryItems: SummaryItem[] = [
    { label: "Budgeted", value: totals.budgeted, hint: monthLabel },
    { label: "Spent", value: totals.spent, hint: "In budgeted categories" },
    {
      label: "Remaining",
      value: totals.remaining,
      hint: totals.over ? "Over budget" : "Available to spend",
      className: totals.over ? "text-destructive" : undefined,
    },
  ];

  return (
    <>
      <PageHeader
        title="Budgets"
        description={`Spending limits for ${monthLabel}.`}
        actions={
          <div className="flex flex-wrap items-end gap-2">
            <MonthPicker month={month} action="/budgets" id="budgets-month" />
            {addButton}
          </div>
        }
      />

      <div className="space-y-4">
        <SummaryCards items={summaryItems} />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">
            {items.length} budget{items.length === 1 ? "" : "s"} for {monthLabel}
          </p>
          <CopyBudgetsButton
            month={month}
            sourceLabel={formatMonthLabel(sourceMonth)}
          />
        </div>

        {items.length === 0 ? (
          <EmptyState
            icon={PiggyBank}
            title={`No budgets for ${monthLabel}`}
            description="Set a limit for an expense category to track how much is left."
            action={addButton}
          />
        ) : (
          <BudgetList items={items} categories={categories} month={month} />
        )}
      </div>
    </>
  );
}
