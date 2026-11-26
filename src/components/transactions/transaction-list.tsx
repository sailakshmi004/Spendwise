import { formatDateLabel } from "@/lib/dates";
import { formatINR } from "@/lib/money";
import type { CategoryOption, TransactionListItem } from "@/lib/queries/transactions";
import { cn } from "@/lib/utils";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TransactionRowActions } from "@/components/transactions/transaction-row-actions";

function Amount({ transaction }: { transaction: TransactionListItem }) {
  const isIncome = transaction.type === "INCOME";

  return (
    <p
      className={cn(
        "font-medium tabular-nums",
        isIncome && "text-emerald-700 dark:text-emerald-400",
      )}
    >
      <span className="sr-only">{isIncome ? "Income" : "Expense"}: </span>
      {isIncome ? "+" : "−"}
      {formatINR(transaction.amount)}
    </p>
  );
}

function CategoryDot({ color }: { color: string | null }) {
  return (
    <span
      aria-hidden="true"
      className="inline-block size-1.5 rounded-full bg-muted-foreground"
      style={color ? { backgroundColor: color } : undefined}
    />
  );
}

export function TransactionList({
  items,
  categories,
}: {
  items: TransactionListItem[];
  categories: CategoryOption[];
}) {
  return (
    <>
      <div className="hidden overflow-hidden rounded-xl border bg-background md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-32">Date</TableHead>
              <TableHead>Description</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead className="w-24 text-right">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((transaction) => (
              <TableRow key={transaction.id}>
                <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                  {formatDateLabel(transaction.date)}
                </TableCell>
                <TableCell>
                  <div className="font-medium">
                    {transaction.description || transaction.category.name}
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <CategoryDot color={transaction.category.color} />
                    {transaction.category.name}
                  </div>
                </TableCell>
                <TableCell className="text-right">
                  <Amount transaction={transaction} />
                </TableCell>
                <TableCell>
                  <TransactionRowActions
                    transaction={transaction}
                    categories={categories}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <ul className="space-y-3 md:hidden">
        {items.map((transaction) => (
          <li key={transaction.id} className="rounded-xl border bg-background p-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate font-medium">
                  {transaction.description || transaction.category.name}
                </p>
                <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <CategoryDot color={transaction.category.color} />
                  {transaction.category.name} · {formatDateLabel(transaction.date)}
                </p>
              </div>
              <Amount transaction={transaction} />
            </div>
            <div className="mt-2 flex justify-end">
              <TransactionRowActions
                transaction={transaction}
                categories={categories}
              />
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
