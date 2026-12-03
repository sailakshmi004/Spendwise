"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import {
  createRecurringPaymentAction,
  updateRecurringPaymentAction,
} from "@/lib/actions/recurring-payments";
import { todayISODate } from "@/lib/dates";
import type { ExpenseCategoryOption } from "@/lib/queries/categories";
import type { RecurringPaymentItem } from "@/lib/queries/recurring-payments";
import { FREQUENCIES, FREQUENCY_LABELS } from "@/lib/recurring";
import {
  recurringPaymentFormSchema,
  type RecurringPaymentFormInput,
} from "@/lib/validations/recurring-payment";
import { toast } from "sonner";

type RecurringFormDialogProps = {
  categories: ExpenseCategoryOption[];
  trigger: React.ReactNode;
  payment?: RecurringPaymentItem;
};

function defaultsFor(payment?: RecurringPaymentItem): RecurringPaymentFormInput {
  if (payment) {
    return {
      name: payment.name,
      amount: payment.amount,
      frequency: payment.frequency,
      nextDueDate: payment.nextDueDate,
      categoryId: payment.category?.id ?? "",
    };
  }

  return {
    name: "",
    amount: "",
    frequency: "MONTHLY",
    nextDueDate: todayISODate(),
    categoryId: "",
  };
}

export function RecurringFormDialog({
  categories,
  trigger,
  payment,
}: RecurringFormDialogProps) {
  const router = useRouter();
  const isEdit = Boolean(payment);
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<RecurringPaymentFormInput>({
    resolver: zodResolver(recurringPaymentFormSchema),
    defaultValues: defaultsFor(payment),
  });

  const { errors } = form.formState;

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    setFormError(null);

    if (nextOpen) {
      form.reset(defaultsFor(payment));
    }
  }

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null);

    startTransition(async () => {
      const result = payment
        ? await updateRecurringPaymentAction(payment.id, values)
        : await createRecurringPaymentAction(values);

      if (!result.ok) {
        if (result.error) {
          setFormError(result.error);
        }

        for (const [field, message] of Object.entries(result.fieldErrors ?? {})) {
          if (message) {
            form.setError(field as keyof RecurringPaymentFormInput, { message });
          }
        }
        return;
      }

      setOpen(false);
      toast.success(isEdit ? "Payment updated" : "Payment added");
      form.reset(defaultsFor(payment));
      router.refresh();
    });
  });

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Edit recurring payment" : "Add recurring payment"}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Update the amount, schedule, or next due date."
              : "Track a bill that repeats. Reminders are shown in the app."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} noValidate className="space-y-4">
          {formError ? (
            <Alert variant="destructive">
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="recurring-name">Name</Label>
            <Input
              id="recurring-name"
              placeholder="Electricity bill"
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? "recurring-name-error" : undefined}
              {...form.register("name")}
            />
            {errors.name ? (
              <p id="recurring-name-error" className="text-sm text-destructive">
                {errors.name.message}
              </p>
            ) : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="recurring-amount">Amount (₹)</Label>
              <Input
                id="recurring-amount"
                inputMode="decimal"
                autoComplete="off"
                placeholder="0.00"
                aria-invalid={Boolean(errors.amount)}
                aria-describedby={errors.amount ? "recurring-amount-error" : undefined}
                {...form.register("amount")}
              />
              {errors.amount ? (
                <p id="recurring-amount-error" className="text-sm text-destructive">
                  {errors.amount.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="recurring-frequency">Frequency</Label>
              <NativeSelect
                id="recurring-frequency"
                className="w-full"
                {...form.register("frequency")}
              >
                {FREQUENCIES.map((frequency) => (
                  <NativeSelectOption key={frequency} value={frequency}>
                    {FREQUENCY_LABELS[frequency]}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="recurring-due-date">Next due date</Label>
              <Input
                id="recurring-due-date"
                type="date"
                aria-invalid={Boolean(errors.nextDueDate)}
                aria-describedby={
                  errors.nextDueDate ? "recurring-due-error" : undefined
                }
                {...form.register("nextDueDate")}
              />
              {errors.nextDueDate ? (
                <p id="recurring-due-error" className="text-sm text-destructive">
                  {errors.nextDueDate.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="recurring-category">Category (optional)</Label>
              <NativeSelect
                id="recurring-category"
                className="w-full"
                aria-invalid={Boolean(errors.categoryId)}
                aria-describedby={
                  errors.categoryId ? "recurring-category-error" : undefined
                }
                {...form.register("categoryId")}
              >
                <NativeSelectOption value="">No category</NativeSelectOption>
                {categories.map((category) => (
                  <NativeSelectOption key={category.id} value={category.id}>
                    {category.name}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
              {errors.categoryId ? (
                <p id="recurring-category-error" className="text-sm text-destructive">
                  {errors.categoryId.message}
                </p>
              ) : null}
            </div>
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
            <Button type="submit" disabled={isPending}>
              {isPending ? "Saving…" : isEdit ? "Save changes" : "Add payment"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
