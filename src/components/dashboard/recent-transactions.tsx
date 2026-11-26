import { formatDateLabel } from "@/lib/dates";
import { formatINR } from "@/lib/money";
import type { TransactionListItem } from "@/lib/queries/transactions";
import { cn } from "@/lib/utils";

export function RecentTransactions({ items }: { items: TransactionListItem[] }) {
  return (
    <ul className="divide-y">
      {items.map((transaction) => {
        const isIncome = transaction.type === "INCOME";

        return (
          <li
            key={transaction.id}
            className="flex items-center justify-between gap-3 py-3"
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">
                {transaction.description || transaction.category.name}
              </p>
              <p className="text-xs text-muted-foreground">
                {transaction.category.name} · {formatDateLabel(transaction.date)}
              </p>
            </div>
            <p
              className={cn(
                "shrink-0 text-sm font-medium tabular-nums",
                isIncome && "text-emerald-600 dark:text-emerald-400",
              )}
            >
              <span className="sr-only">{isIncome ? "Income" : "Expense"}: </span>
              {isIncome ? "+" : "−"}
              {formatINR(transaction.amount)}
            </p>
          </li>
        );
      })}
    </ul>
  );
}
