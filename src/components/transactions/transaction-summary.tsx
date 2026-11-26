import { formatINR } from "@/lib/money";
import type { TransactionSummary } from "@/lib/queries/transactions";

export function TransactionSummaryCards({ summary }: { summary: TransactionSummary }) {
  const items = [
    {
      label: "Income",
      value: summary.income,
      className: "text-emerald-600 dark:text-emerald-400",
    },
    { label: "Expenses", value: summary.expense, className: "" },
    { label: "Net", value: summary.net, className: "" },
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {items.map((item) => (
        <div key={item.label} className="rounded-xl border bg-background p-4">
          <p className="text-xs font-medium text-muted-foreground">{item.label}</p>
          <p className={`mt-1 text-lg font-semibold tabular-nums ${item.className}`}>
            {formatINR(item.value)}
          </p>
        </div>
      ))}
    </div>
  );
}
