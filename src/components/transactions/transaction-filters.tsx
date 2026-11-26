import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import type { CategoryOption } from "@/lib/queries/transactions";
import type { TransactionFilters } from "@/lib/transaction-filters";

export function TransactionFiltersForm({
  filters,
  categories,
}: {
  filters: TransactionFilters;
  categories: CategoryOption[];
}) {
  return (
    <form method="get" action="/transactions" className="rounded-xl border bg-background p-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="space-y-1.5 lg:col-span-2">
          <Label htmlFor="filter-q">Search</Label>
          <Input
            id="filter-q"
            name="q"
            defaultValue={filters.q ?? ""}
            placeholder="Description or category"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="filter-type">Type</Label>
          <NativeSelect
            id="filter-type"
            name="type"
            defaultValue={filters.type ?? ""}
            className="w-full"
          >
            <NativeSelectOption value="">All types</NativeSelectOption>
            <NativeSelectOption value="INCOME">Income</NativeSelectOption>
            <NativeSelectOption value="EXPENSE">Expense</NativeSelectOption>
          </NativeSelect>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="filter-categoryId">Category</Label>
          <NativeSelect
            id="filter-categoryId"
            name="categoryId"
            defaultValue={filters.categoryId ?? ""}
            className="w-full"
          >
            <NativeSelectOption value="">All categories</NativeSelectOption>
            {categories.map((category) => (
              <NativeSelectOption key={category.id} value={category.id}>
                {category.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="filter-month">Month</Label>
          <Input id="filter-month" type="month" name="month" defaultValue={filters.month ?? ""} />
        </div>
      </div>

      <div className="mt-3 flex items-center justify-end gap-2">
        <Button asChild variant="ghost">
          <Link href="/transactions">Reset</Link>
        </Button>
        <Button type="submit" variant="secondary">
          Apply filters
        </Button>
      </div>
    </form>
  );
}
