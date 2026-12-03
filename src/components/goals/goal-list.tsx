import { Pencil, Trash2 } from "lucide-react";

import { GoalFormDialog } from "@/components/goals/goal-form-dialog";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import { deleteSavingsGoalAction } from "@/lib/actions/savings-goals";
import { formatDateLabel } from "@/lib/dates";
import { formatINR } from "@/lib/money";
import type { SavingsGoalItem } from "@/lib/queries/savings-goals";
import { cn } from "@/lib/utils";

export function GoalList({ items }: { items: SavingsGoalItem[] }) {
  return (
    <ul className="space-y-3">
      {items.map((goal) => {
        const barWidth = Math.min(Math.max(goal.percentage, 0), 100);

        return (
          <li key={goal.id} className="rounded-xl border bg-background p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-medium">{goal.name}</p>
                <p className="text-xs text-muted-foreground">
                  Target {formatDateLabel(goal.targetDate)}
                  {goal.overdue ? (
                    <span className="ml-1 font-medium text-destructive">· Overdue</span>
                  ) : null}
                </p>
              </div>

              <div className="text-right">
                <p className="text-sm font-medium tabular-nums">
                  {formatINR(goal.savedAmount)}{" "}
                  <span className="font-normal text-muted-foreground">
                    of {formatINR(goal.targetAmount)}
                  </span>
                </p>
                <p className="text-xs text-muted-foreground">
                  {Math.round(goal.percentage)}% saved
                </p>
              </div>
            </div>

            <div
              className="mt-3 h-2 w-full overflow-hidden rounded-full bg-muted"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(Math.min(goal.percentage, 100))}
              aria-label={`${goal.name} saved`}
            >
              <div
                className={cn(
                  "h-full rounded-full",
                  goal.completed
                    ? "bg-emerald-600 dark:bg-emerald-500"
                    : goal.overdue
                      ? "bg-destructive"
                      : "bg-primary",
                )}
                style={{ width: `${barWidth}%` }}
              />
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <p
                className={cn(
                  "text-xs",
                  goal.completed
                    ? "text-emerald-700 dark:text-emerald-400"
                    : goal.overdue
                      ? "text-destructive"
                      : "text-muted-foreground",
                )}
              >
                {goal.completed
                  ? goal.overBy !== "0.00"
                    ? `${formatINR(goal.overBy)} over target`
                    : "Goal reached"
                  : `${formatINR(goal.remaining)} remaining`}
              </p>

              <div className="flex items-center gap-1">
                <GoalFormDialog
                  goal={goal}
                  trigger={
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Edit goal ${goal.name}`}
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
                      aria-label={`Delete goal ${goal.name}`}
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </Button>
                  }
                  title="Delete savings goal?"
                  description="This removes the goal and its saved amount. Transactions are not affected."
                  confirmLabel="Delete"
                  successMessage="Goal deleted"
                  action={deleteSavingsGoalAction}
                  fields={{ id: goal.id }}
                />
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
