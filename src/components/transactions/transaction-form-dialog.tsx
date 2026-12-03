"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";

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
  createTransactionAction,
  updateTransactionAction,
} from "@/lib/actions/transactions";
import { todayISODate } from "@/lib/dates";
import type { CategoryOption, TransactionListItem } from "@/lib/queries/transactions";
import { cn } from "@/lib/utils";
import {
  transactionFormSchema,
  type TransactionFormInput,
} from "@/lib/validations/transaction";
import { toast } from "sonner";

type TransactionFormDialogProps = {
  categories: CategoryOption[];
  trigger: React.ReactNode;
  /** When present the dialog edits this transaction instead of creating one. */
  transaction?: TransactionListItem;
};

function defaultsFor(transaction?: TransactionListItem): TransactionFormInput {
  if (transaction) {
    return {
      type: transaction.type,
      amount: transaction.amount,
      categoryId: transaction.category.id,
      date: transaction.date,
      description: transaction.description ?? "",
    };
  }

  return {
    type: "EXPENSE",
    amount: "",
    categoryId: "",
    date: todayISODate(),
    description: "",
  };
}

export function TransactionFormDialog({
  categories,
  trigger,
  transaction,
}: TransactionFormDialogProps) {
  const router = useRouter();
  const isEdit = Boolean(transaction);
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<TransactionFormInput>({
    resolver: zodResolver(transactionFormSchema),
    defaultValues: defaultsFor(transaction),
  });

  const { errors } = form.formState;
  // useWatch can return undefined on the first render. Falling back to the
  // initial type keeps the matching category options mounted, which is what
  // lets the select show the saved category when editing.
  const watchedType = useWatch({ control: form.control, name: "type" });
  const type = watchedType ?? transaction?.type ?? "EXPENSE";
  const availableCategories = categories.filter((category) => category.type === type);

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    setFormError(null);

    if (nextOpen) {
      form.reset(defaultsFor(transaction));
    }
  }

  function handleTypeChange(nextType: TransactionFormInput["type"]) {
    form.setValue("type", nextType);
    const currentCategory = form.getValues("categoryId");
    const stillValid = categories.some(
      (category) => category.id === currentCategory && category.type === nextType,
    );

    if (!stillValid) {
      form.setValue("categoryId", "");
    }
  }

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null);

    startTransition(async () => {
      const result = transaction
        ? await updateTransactionAction(transaction.id, values)
        : await createTransactionAction(values);

      if (!result.ok) {
        if (result.error) {
          setFormError(result.error);
        }

        for (const [field, message] of Object.entries(result.fieldErrors ?? {})) {
          if (message) {
            form.setError(field as keyof TransactionFormInput, { message });
          }
        }
        return;
      }

      setOpen(false);
      toast.success(isEdit ? "Transaction updated" : "Transaction added");
      form.reset(defaultsFor(transaction));
      router.refresh();
    });
  });

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit transaction" : "Add transaction"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Update the details of this transaction."
              : "Record an income or expense. Amounts are in INR."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} noValidate className="space-y-4">
          {formError ? (
            <Alert variant="destructive">
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          ) : null}

          <fieldset className="space-y-1.5">
            <legend className="text-sm font-medium">Type</legend>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { value: "EXPENSE", label: "Expense" },
                  { value: "INCOME", label: "Income" },
                ] as const
              ).map((option) => (
                <label
                  key={option.value}
                  className={cn(
                    "flex cursor-pointer items-center justify-center rounded-lg border px-3 py-2 text-sm font-medium transition-colors",
                    type === option.value
                      ? "border-primary bg-secondary text-secondary-foreground"
                      : "text-muted-foreground hover:bg-muted",
                  )}
                >
                  <input
                    type="radio"
                    name="type"
                    value={option.value}
                    checked={type === option.value}
                    onChange={() => handleTypeChange(option.value)}
                    className="sr-only"
                  />
                  {option.label}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="amount">Amount (₹)</Label>
              <Input
                id="amount"
                inputMode="decimal"
                autoComplete="off"
                placeholder="0.00"
                aria-invalid={Boolean(errors.amount)}
                aria-describedby={errors.amount ? "amount-error" : undefined}
                {...form.register("amount")}
              />
              {errors.amount ? (
                <p id="amount-error" className="text-sm text-destructive">
                  {errors.amount.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="date">Date</Label>
              <Input
                id="date"
                type="date"
                aria-invalid={Boolean(errors.date)}
                aria-describedby={errors.date ? "date-error" : undefined}
                {...form.register("date")}
              />
              {errors.date ? (
                <p id="date-error" className="text-sm text-destructive">
                  {errors.date.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="categoryId">Category</Label>
            <NativeSelect
              id="categoryId"
              className="w-full"
              aria-invalid={Boolean(errors.categoryId)}
              aria-describedby={errors.categoryId ? "category-error" : undefined}
              {...form.register("categoryId")}
            >
              <NativeSelectOption value="">Select a category</NativeSelectOption>
              {availableCategories.map((category) => (
                <NativeSelectOption key={category.id} value={category.id}>
                  {category.name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
            {errors.categoryId ? (
              <p id="category-error" className="text-sm text-destructive">
                {errors.categoryId.message}
              </p>
            ) : availableCategories.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No {type === "INCOME" ? "income" : "expense"} categories available.
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="description">Description (optional)</Label>
            <Input
              id="description"
              maxLength={200}
              placeholder="What was this for?"
              aria-invalid={Boolean(errors.description)}
              aria-describedby={errors.description ? "description-error" : undefined}
              {...form.register("description")}
            />
            {errors.description ? (
              <p id="description-error" className="text-sm text-destructive">
                {errors.description.message}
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
              {isPending ? "Saving…" : isEdit ? "Save changes" : "Add transaction"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
