import { Pencil, Trash2 } from "lucide-react";

import { BudgetFormDialog } from "@/components/budgets/budget-form-dialog";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import { deleteBudgetAction } from "@/lib/actions/budgets";
import { formatINR } from "@/lib/money";
import type { BudgetListItem } from "@/lib/queries/budgets";
import { cn } from "@/lib/utils";

type ExpenseCategory = { id: string; name: string; color: string | null };

export function BudgetList({
  items,
  categories,
  month,
}: {
  items: BudgetListItem[];
  categories: ExpenseCategory[];
  month: string;
}) {
  return (
    <ul className="space-y-3">
      {items.map((item) => {
        const barWidth = Math.min(Math.max(item.percentage, 0), 100);

        return (
          <li key={item.id} className="rounded-xl border bg-background p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="flex items-center gap-2 font-medium">
                  <span
                    className="size-2 shrink-0 rounded-full bg-muted-foreground"
                    style={
                      item.category.color
                        ? { backgroundColor: item.category.color }
                        : undefined
                    }
                    aria-hidden="true"
                  />
                  {item.category.name}
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatINR(item.spent)} of {formatINR(item.amount)} spent
                </p>
              </div>

              <div className="text-right">
                <p
                  className={cn(
                    "text-sm font-medium tabular-nums",
                    item.over && "text-destructive",
                  )}
                >
                  {item.over
                    ? `Over by ${formatINR(item.overBy)}`
                    : `${formatINR(item.remaining)} left`}
                </p>
                <p className="text-xs text-muted-foreground">
                  {Math.round(item.percentage)}% used
                </p>
              </div>
            </div>

            <div
              className="mt-3 h-2 w-full overflow-hidden rounded-full bg-muted"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(Math.min(item.percentage, 100))}
              aria-label={`${item.category.name} budget used`}
            >
              <div
                className={cn(
                  "h-full rounded-full",
                  item.over
                    ? "bg-destructive"
                    : "bg-emerald-600 dark:bg-emerald-500",
                )}
                style={{ width: `${barWidth}%` }}
              />
            </div>

            <div className="mt-2 flex justify-end gap-1">
              <BudgetFormDialog
                categories={categories}
                month={month}
                budget={item}
                trigger={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Edit budget for ${item.category.name}`}
                  >
                    <Pencil className="size-4" aria-hidden="true" />
                  </Button>
                }
              />

              <ConfirmDialog
                trigger={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Delete budget for ${item.category.name}`}
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </Button>
                }
                title="Delete budget?"
                description="This removes the budget for this category and month. Transactions are not affected."
                confirmLabel="Delete"
                successMessage="Budget deleted"
                action={deleteBudgetAction}
                fields={{ id: item.id }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
