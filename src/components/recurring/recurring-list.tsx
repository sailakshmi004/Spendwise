import { Pause, Pencil, Play, Trash2 } from "lucide-react";

import { MarkPaidDialog } from "@/components/recurring/mark-paid-dialog";
import { RecurringFormDialog } from "@/components/recurring/recurring-form-dialog";
import { RecurringStatusBadge } from "@/components/recurring/status-badge";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import {
  deleteRecurringPaymentAction,
  toggleRecurringPaymentAction,
} from "@/lib/actions/recurring-payments";
import { formatDateLabel } from "@/lib/dates";
import { formatINR } from "@/lib/money";
import type { ExpenseCategoryOption } from "@/lib/queries/categories";
import type { RecurringPaymentItem } from "@/lib/queries/recurring-payments";
import { FREQUENCY_LABELS } from "@/lib/recurring";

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
              <RecurringStatusBadge status={payment.status} />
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
              <MarkPaidDialog
                payment={payment}
                categories={categories}
                trigger={
                  <Button type="button" size="sm" variant="secondary">
                    Mark paid
                  </Button>
                }
              />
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
              successMessage="Payment deleted"
              action={deleteRecurringPaymentAction}
              fields={{ id: payment.id }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
