import { Plus } from "lucide-react";
import type { Metadata } from "next";

import { CategoryFormDialog } from "@/components/categories/category-form-dialog";
import { CategoryList } from "@/components/categories/category-list";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { getCategoriesWithUsage } from "@/lib/queries/categories";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Categories · SpendWise",
};

export const instant = false;

export default async function CategoriesPage() {
  const user = await requireUser();
  const items = await getCategoriesWithUsage(user.id);

  const expenses = items.filter((item) => item.type === "EXPENSE");
  const income = items.filter((item) => item.type === "INCOME");

  const addButton = (
    <CategoryFormDialog
      trigger={
        <Button>
          <Plus className="size-4" aria-hidden="true" />
          Add category
        </Button>
      }
    />
  );

  return (
    <>
      <PageHeader
        title="Categories"
        description="Group transactions, budgets, and recurring payments. A category in use cannot be deleted."
        actions={addButton}
      />

      <div className="space-y-6">
        {expenses.length > 0 ? (
          <section className="space-y-3">
            <h2 className="text-sm font-semibold">
              Expense{" "}
              <span className="font-normal text-muted-foreground">
                ({expenses.length})
              </span>
            </h2>
            <CategoryList items={expenses} />
          </section>
        ) : null}

        {income.length > 0 ? (
          <section className="space-y-3">
            <h2 className="text-sm font-semibold">
              Income{" "}
              <span className="font-normal text-muted-foreground">
                ({income.length})
              </span>
            </h2>
            <CategoryList items={income} />
          </section>
        ) : null}

        {items.length === 0 ? (
          <p className="rounded-xl border border-dashed bg-background p-6 text-center text-sm text-muted-foreground">
            No categories yet. Add one to start recording transactions.
          </p>
        ) : null}
      </div>
    </>
  );
}
