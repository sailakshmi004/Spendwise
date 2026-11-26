import { Pause, Pencil, Play, Trash2 } from "lucide-react";

import { RecurringFormDialog } from "@/components/recurring/recurring-form-dialog";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  deleteRecurringPaymentAction,
  markRecurringPaymentPaidAction,
  toggleRecurringPaymentAction,
} from "@/lib/actions/recurring-payments";
import { formatDateLabel } from "@/lib/dates";
import { formatINR } from "@/lib/money";
import type { ExpenseCategoryOption } from "@/lib/queries/categories";
import type { RecurringPaymentItem } from "@/lib/queries/recurring-payments";
import { FREQUENCY_LABELS, type RecurringStatus } from "@/lib/recurring";

const STATUS_LABELS: Record<RecurringStatus, string> = {
  overdue: "Overdue",
  dueToday: "Due today",
  dueSoon: "Due soon",
  upcoming: "Upcoming",
  paused: "Paused",
};

const STATUS_VARIANTS: Record<
  RecurringStatus,
  "default" | "secondary" | "destructive" | "outline"
> = {
  overdue: "destructive",
  dueToday: "default",
  dueSoon: "secondary",
  upcoming: "outline",
  paused: "outline",
};

export function RecurringList({
  items,
  categories,
}: {
  items: RecurringPaymentItem[];
  categories: ExpenseCategoryOption[];
}) {
  return (
    <ul className="space-y-3">
      {items.map((payment) => (
        <li key={payment.id} className="rounded-xl border bg-background p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-medium">{payment.name}</p>
              <p className="text-xs text-muted-foreground">
                {payment.category?.name ?? "No category"} ·{" "}
                {FREQUENCY_LABELS[payment.frequency]}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <p className="text-sm font-medium tabular-nums">
                {formatINR(payment.amount)}
              </p>
              <Badge variant={STATUS_VARIANTS[payment.status]}>
                {STATUS_LABELS[payment.status]}
              </Badge>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>
              Due {formatDateLabel(payment.nextDueDate)}
              {payment.status === "overdue" ? " · payment missed" : null}
            </span>
            <span>
              {payment.lastPaidAt
                ? `Last paid ${formatDateLabel(payment.lastPaidAt)}`
                : "Not paid yet"}
            </span>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-end gap-1 border-t pt-3">
            {payment.isActive ? (
              <form action={markRecurringPaymentPaidAction}>
                <input type="hidden" name="id" value={payment.id} />
                <Button type="submit" size="sm" variant="secondary">
                  Mark paid
                </Button>
              </form>
            ) : null}

            <form action={toggleRecurringPaymentAction}>
              <input type="hidden" name="id" value={payment.id} />
              <input
                type="hidden"
                name="active"
                value={payment.isActive ? "false" : "true"}
              />
              <Button
                type="submit"
                size="icon-sm"
                variant="ghost"
                aria-label={
                  payment.isActive ? `Pause ${payment.name}` : `Resume ${payment.name}`
                }
              >
                {payment.isActive ? (
                  <Pause className="size-4" aria-hidden="true" />
                ) : (
                  <Play className="size-4" aria-hidden="true" />
                )}
              </Button>
            </form>

            <RecurringFormDialog
              categories={categories}
              payment={payment}
              trigger={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Edit ${payment.name}`}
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
                  aria-label={`Delete ${payment.name}`}
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </Button>
              }
              title="Delete recurring payment?"
              description="This removes the payment and its schedule. Recorded transactions are not affected."
              confirmLabel="Delete"
              action={deleteRecurringPaymentAction}
              fields={{ id: payment.id }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
