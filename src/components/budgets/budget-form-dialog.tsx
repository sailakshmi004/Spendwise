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
import { saveBudgetAction } from "@/lib/actions/budgets";
import { formatMonthLabel } from "@/lib/dates";
import type { BudgetListItem } from "@/lib/queries/budgets";
import {
  budgetFormSchema,
  type BudgetFormInput,
} from "@/lib/validations/budget";
import { toast } from "sonner";

type ExpenseCategory = { id: string; name: string; color: string | null };

type BudgetFormDialogProps = {
  categories: ExpenseCategory[];
  month: string;
  trigger: React.ReactNode;
  /** When present the dialog only edits the amount for this budget. */
  budget?: BudgetListItem;
};

function defaultsFor(month: string, budget?: BudgetListItem): BudgetFormInput {
  return {
    categoryId: budget?.category.id ?? "",
    month,
    amount: budget?.amount ?? "",
  };
}

export function BudgetFormDialog({
  categories,
  month,
  trigger,
  budget,
}: BudgetFormDialogProps) {
  const router = useRouter();
  const isEdit = Boolean(budget);
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<BudgetFormInput>({
    resolver: zodResolver(budgetFormSchema),
    defaultValues: defaultsFor(month, budget),
  });

  const { errors } = form.formState;

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    setFormError(null);

    if (nextOpen) {
      form.reset(defaultsFor(month, budget));
    }
  }

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null);

    startTransition(async () => {
      // Category and month are fixed when editing; only the amount changes.
      const payload: BudgetFormInput = budget
        ? { categoryId: budget.category.id, month, amount: values.amount }
        : values;

      const result = await saveBudgetAction(payload);

      if (!result.ok) {
        if (result.error) {
          setFormError(result.error);
        }

        for (const [field, message] of Object.entries(result.fieldErrors ?? {})) {
          if (message) {
            form.setError(field as keyof BudgetFormInput, { message });
          }
        }
        return;
      }

      setOpen(false);
      toast.success(isEdit ? "Budget updated" : "Budget added");
      form.reset(defaultsFor(month, budget));
      router.refresh();
    });
  });

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit budget" : "Add budget"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Change the amount for this category and month."
              : "Set a spending limit for one expense category in a month."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} noValidate className="space-y-4">
          {formError ? (
            <Alert variant="destructive">
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          ) : null}

          {isEdit && budget ? (
            <div className="rounded-lg border bg-muted/40 p-3">
              <p className="text-sm font-medium">{budget.category.name}</p>
              <p className="text-xs text-muted-foreground">{formatMonthLabel(month)}</p>
            </div>
          ) : (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="budget-categoryId">Category</Label>
                <NativeSelect
                  id="budget-categoryId"
                  className="w-full"
                  aria-invalid={Boolean(errors.categoryId)}
                  aria-describedby={
                    errors.categoryId ? "budget-category-error" : undefined
                  }
                  {...form.register("categoryId")}
                >
                  <NativeSelectOption value="">Select a category</NativeSelectOption>
                  {categories.map((category) => (
                    <NativeSelectOption key={category.id} value={category.id}>
                      {category.name}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
                {errors.categoryId ? (
                  <p id="budget-category-error" className="text-sm text-destructive">
                    {errors.categoryId.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="budget-month">Month</Label>
                <Input
                  id="budget-month"
                  type="month"
                  aria-invalid={Boolean(errors.month)}
                  aria-describedby={errors.month ? "budget-month-error" : undefined}
                  {...form.register("month")}
                />
                {errors.month ? (
                  <p id="budget-month-error" className="text-sm text-destructive">
                    {errors.month.message}
                  </p>
                ) : null}
              </div>
            </>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="budget-amount">Amount (₹)</Label>
            <Input
              id="budget-amount"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0.00"
              aria-invalid={Boolean(errors.amount)}
              aria-describedby={errors.amount ? "budget-amount-error" : undefined}
              {...form.register("amount")}
            />
            {errors.amount ? (
              <p id="budget-amount-error" className="text-sm text-destructive">
                {errors.amount.message}
              </p>
            ) : null}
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
              {isPending ? "Saving…" : isEdit ? "Save changes" : "Add budget"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
