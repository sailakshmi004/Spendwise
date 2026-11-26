import { Plus, Repeat } from "lucide-react";
import type { Metadata } from "next";

import { RecurringFormDialog } from "@/components/recurring/recurring-form-dialog";
import { RecurringList } from "@/components/recurring/recurring-list";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { getExpenseCategoryOptions } from "@/lib/queries/categories";
import { getRecurringPayments } from "@/lib/queries/recurring-payments";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Recurring payments · SpendWise",
};

export const instant = false;

export default async function RecurringPage() {
  const user = await requireUser();
  const [items, categories] = await Promise.all([
    getRecurringPayments(user.id),
    getExpenseCategoryOptions(user.id),
  ]);

  const active = items.filter((item) => item.isActive);
  const paused = items.filter((item) => !item.isActive);

  const addButton = (
    <RecurringFormDialog
      categories={categories}
      trigger={
        <Button>
          <Plus className="size-4" aria-hidden="true" />
          Add payment
        </Button>
      }
    />
  );

  return (
    <>
      <PageHeader
        title="Recurring payments"
        description="Bills that repeat, with their next due date."
        actions={addButton}
      />

      {items.length === 0 ? (
        <EmptyState
          icon={Repeat}
          title="No recurring payments yet"
          description="Add a bill with its amount, frequency, and next due date."
          action={addButton}
        />
      ) : (
        <div className="space-y-6">
          <section className="space-y-3">
            <h2 className="text-sm font-semibold">
              Upcoming{" "}
              <span className="font-normal text-muted-foreground">
                ({active.length})
              </span>
            </h2>

            {active.length > 0 ? (
              <RecurringList items={active} categories={categories} />
            ) : (
              <p className="rounded-xl border border-dashed bg-background p-4 text-sm text-muted-foreground">
                No active payments. Resume one below or add a new payment.
              </p>
            )}
          </section>

          {paused.length > 0 ? (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold">
                Paused{" "}
                <span className="font-normal text-muted-foreground">
                  ({paused.length})
                </span>
              </h2>
              <RecurringList items={paused} categories={categories} />
            </section>
          ) : null}
        </div>
      )}
    </>
  );
}
