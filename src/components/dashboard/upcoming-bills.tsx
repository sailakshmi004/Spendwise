import { RecurringStatusBadge } from "@/components/recurring/status-badge";
import { formatDateLabel } from "@/lib/dates";
import { formatINR } from "@/lib/money";
import type { UpcomingBill } from "@/lib/queries/recurring-payments";

export function UpcomingBills({ items }: { items: UpcomingBill[] }) {
  return (
    <ul className="divide-y">
      {items.map((bill) => (
        <li
          key={bill.id}
          className="flex items-center justify-between gap-3 py-3"
        >
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{bill.name}</p>
            <p className="text-xs text-muted-foreground">
              Due {formatDateLabel(bill.nextDueDate)}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <p className="text-sm font-medium tabular-nums">
              {formatINR(bill.amount)}
            </p>
            <RecurringStatusBadge status={bill.status} />
          </div>
        </li>
      ))}
    </ul>
  );
}
