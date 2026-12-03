"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { markRecurringPaymentPaidAction } from "@/lib/actions/recurring-payments";
import { formatDateLabel } from "@/lib/dates";
import { formatINRNumber } from "@/lib/format";
import type { ExpenseCategoryOption } from "@/lib/queries/categories";
import type { RecurringPaymentItem } from "@/lib/queries/recurring-payments";
import { FREQUENCY_LABELS } from "@/lib/recurring";
import { toast } from "sonner";

type MarkPaidDialogProps = {
  payment: RecurringPaymentItem;
  categories: ExpenseCategoryOption[];
  trigger: React.ReactNode;
};

/**
 * Marks one occurrence as paid. Optionally records the matching expense in the
 * same database transaction, so the schedule and the ledger cannot drift apart.
 */
export function MarkPaidDialog({
  payment,
  categories,
  trigger,
}: MarkPaidDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [recordExpense, setRecordExpense] = useState(true);
  const [categoryId, setCategoryId] = useState(payment.category?.id ?? "");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    setError(null);

    if (nextOpen) {
      setRecordExpense(true);
      setCategoryId(payment.category?.id ?? "");
    }
  }

  function handleSubmit() {
    setError(null);

    startTransition(async () => {
      const result = await markRecurringPaymentPaidAction({
        id: payment.id,
        recordExpense,
        categoryId: categoryId || undefined,
      });

      if (!result.ok) {
        setError(result.error);
        return;
      }

      setOpen(false);
      toast.success(
        recordExpense
          ? "Payment marked paid and expense recorded"
          : "Payment marked paid",
      );
      router.refresh();
    });
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Mark &ldquo;{payment.name}&rdquo; as paid</DialogTitle>
          <DialogDescription>
            {formatINRNumber(Number(payment.amount))} due {formatDateLabel(payment.nextDueDate)} ·{" "}
            {FREQUENCY_LABELS[payment.frequency]}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {error ? (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}

          <div className="flex items-start gap-2">
            <Checkbox
              id="mark-paid-record"
              checked={recordExpense}
              onCheckedChange={(checked) => setRecordExpense(checked === true)}
            />
            <div className="grid gap-1">
              <Label htmlFor="mark-paid-record">Also add this expense</Label>
              <p className="text-xs text-muted-foreground">
                Creates a transaction for this amount, dated the due date.
              </p>
            </div>
          </div>

          {recordExpense ? (
            <div className="space-y-1.5">
              <Label htmlFor="mark-paid-category">Category</Label>
              <NativeSelect
                id="mark-paid-category"
                className="w-full"
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
              >
                <NativeSelectOption value="">Select a category</NativeSelectOption>
                {categories.map((category) => (
                  <NativeSelectOption key={category.id} value={category.id}>
                    {category.name}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </div>
          ) : null}

          <p className="text-xs text-muted-foreground">
            The next due date moves forward by one period (
            {FREQUENCY_LABELS[payment.frequency]}).
          </p>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => setOpen(false)}
            disabled={isPending}
          >
            Cancel
          </Button>
          <Button type="button" onClick={handleSubmit} disabled={isPending}>
            {isPending
              ? "Saving…"
              : recordExpense
                ? "Mark paid & record"
                : "Mark paid"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
