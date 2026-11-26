import { Plus, Target } from "lucide-react";
import type { Metadata } from "next";

import { GoalFormDialog } from "@/components/goals/goal-form-dialog";
import { GoalList } from "@/components/goals/goal-list";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { SummaryCards, type SummaryItem } from "@/components/shared/summary-cards";
import { Button } from "@/components/ui/button";
import { getSavingsGoals } from "@/lib/queries/savings-goals";
import { summarizeSavings } from "@/lib/savings-goal";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Savings goals · SpendWise",
};

export const instant = false;

export default async function GoalsPage() {
  const user = await requireUser();
  const items = await getSavingsGoals(user.id);
  const totals = summarizeSavings(items);

  const addButton = (
    <GoalFormDialog
      trigger={
        <Button>
          <Plus className="size-4" aria-hidden="true" />
          Add goal
        </Button>
      }
    />
  );

  const summaryItems: SummaryItem[] = [
    { label: "Saved", value: totals.saved, hint: "Across all goals" },
    {
      label: "Total target",
      value: totals.target,
      hint: `${items.length} goal${items.length === 1 ? "" : "s"}`,
    },
    { label: "Remaining", value: totals.remaining, hint: "Still to save" },
  ];

  return (
    <>
      <PageHeader
        title="Savings goals"
        description="Targets you are saving towards and how far along you are."
        actions={addButton}
      />

      <div className="space-y-4">
        <SummaryCards items={summaryItems} />

        {items.length === 0 ? (
          <EmptyState
            icon={Target}
            title="No savings goals yet"
            description="Create a goal with a target amount and date to start tracking."
            action={addButton}
          />
        ) : (
          <GoalList items={items} />
        )}
      </div>
    </>
  );
}
