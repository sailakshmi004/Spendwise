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
import {
  createSavingsGoalAction,
  updateSavingsGoalAction,
} from "@/lib/actions/savings-goals";
import { todayISODate } from "@/lib/dates";
import type { SavingsGoalItem } from "@/lib/queries/savings-goals";
import {
  savingsGoalFormSchema,
  type SavingsGoalFormInput,
} from "@/lib/validations/savings-goal";
import { toast } from "sonner";

type GoalFormDialogProps = {
  trigger: React.ReactNode;
  goal?: SavingsGoalItem;
};

/** Six months ahead, first of the month: a practical default target date. */
function defaultTargetDate(): string {
  const [year, month] = todayISODate().split("-").map(Number);
  const date = new Date(Date.UTC(year, month + 5, 1));

  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-01`;
}

function defaultsFor(goal?: SavingsGoalItem): SavingsGoalFormInput {
  if (goal) {
    return {
      name: goal.name,
      targetAmount: goal.targetAmount,
      savedAmount: goal.savedAmount,
      targetDate: goal.targetDate,
    };
  }

  return {
    name: "",
    targetAmount: "",
    savedAmount: "0",
    targetDate: defaultTargetDate(),
  };
}

export function GoalFormDialog({ trigger, goal }: GoalFormDialogProps) {
  const router = useRouter();
  const isEdit = Boolean(goal);
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<SavingsGoalFormInput>({
    resolver: zodResolver(savingsGoalFormSchema),
    defaultValues: defaultsFor(goal),
  });

  const { errors } = form.formState;

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    setFormError(null);

    if (nextOpen) {
      form.reset(defaultsFor(goal));
    }
  }

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null);

    startTransition(async () => {
      const result = goal
        ? await updateSavingsGoalAction(goal.id, values)
        : await createSavingsGoalAction(values);

      if (!result.ok) {
        if (result.error) {
          setFormError(result.error);
        }

        for (const [field, message] of Object.entries(result.fieldErrors ?? {})) {
          if (message) {
            form.setError(field as keyof SavingsGoalFormInput, { message });
          }
        }
        return;
      }

      setOpen(false);
      toast.success(isEdit ? "Goal updated" : "Goal added");
      form.reset(defaultsFor(goal));
      router.refresh();
    });
  });

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit goal" : "Add savings goal"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Update the target, what you have saved, or the target date."
              : "Set a target amount and date, and track what you save."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} noValidate className="space-y-4">
          {formError ? (
            <Alert variant="destructive">
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="goal-name">Name</Label>
            <Input
              id="goal-name"
              placeholder="Emergency fund"
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? "goal-name-error" : undefined}
              {...form.register("name")}
            />
            {errors.name ? (
              <p id="goal-name-error" className="text-sm text-destructive">
                {errors.name.message}
              </p>
            ) : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="goal-target">Target amount (₹)</Label>
              <Input
                id="goal-target"
                inputMode="decimal"
                autoComplete="off"
                placeholder="50000"
                aria-invalid={Boolean(errors.targetAmount)}
                aria-describedby={errors.targetAmount ? "goal-target-error" : undefined}
                {...form.register("targetAmount")}
              />
              {errors.targetAmount ? (
                <p id="goal-target-error" className="text-sm text-destructive">
                  {errors.targetAmount.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="goal-saved">Saved so far (₹)</Label>
              <Input
                id="goal-saved"
                inputMode="decimal"
                autoComplete="off"
                placeholder="0"
                aria-invalid={Boolean(errors.savedAmount)}
                aria-describedby={errors.savedAmount ? "goal-saved-error" : undefined}
                {...form.register("savedAmount")}
              />
              {errors.savedAmount ? (
                <p id="goal-saved-error" className="text-sm text-destructive">
                  {errors.savedAmount.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="goal-date">Target date</Label>
            <Input
              id="goal-date"
              type="date"
              aria-invalid={Boolean(errors.targetDate)}
              aria-describedby={errors.targetDate ? "goal-date-error" : undefined}
              {...form.register("targetDate")}
            />
            {errors.targetDate ? (
              <p id="goal-date-error" className="text-sm text-destructive">
                {errors.targetDate.message}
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
              {isPending ? "Saving…" : isEdit ? "Save changes" : "Add goal"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
