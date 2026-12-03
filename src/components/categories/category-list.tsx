import { Pencil, Trash2 } from "lucide-react";

import { CategoryFormDialog } from "@/components/categories/category-form-dialog";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import { deleteCategoryAction } from "@/lib/actions/categories";
import type { CategoryWithUsage } from "@/lib/queries/categories";

function plural(count: number, singular: string, pluralForm = `${singular}s`) {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}

function usageText(category: CategoryWithUsage): string {
  const parts: string[] = [];

  if (category.transactionCount > 0) {
    parts.push(plural(category.transactionCount, "transaction"));
  }
  if (category.budgetCount > 0) {
    parts.push(plural(category.budgetCount, "budget"));
  }
  if (category.recurringCount > 0) {
    parts.push(plural(category.recurringCount, "recurring payment"));
  }

  return parts.length > 0 ? `Used by ${parts.join(", ")}` : "Not used yet";
}

export function CategoryList({ items }: { items: CategoryWithUsage[] }) {
  return (
    <ul className="divide-y overflow-hidden rounded-xl border bg-background">
      {items.map((category) => {
        const usage = usageText(category);

        return (
          <li
            key={category.id}
            className="flex items-center justify-between gap-3 p-3"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span
                className="size-3 shrink-0 rounded-full bg-muted-foreground"
                style={
                  category.color ? { backgroundColor: category.color } : undefined
                }
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{category.name}</p>
                <p className="text-xs text-muted-foreground">{usage}</p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <CategoryFormDialog
                category={category}
                trigger={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Edit ${category.name}`}
                  >
                    <Pencil className="size-4" aria-hidden="true" />
                  </Button>
                }
              />

              {category.deletable ? (
                <ConfirmDialog
                  trigger={
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Delete ${category.name}`}
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </Button>
                  }
                  title="Delete category?"
                  description={`This removes "${category.name}". It is not used by anything, so no records are affected.`}
                  confirmLabel="Delete"
                  successMessage="Category deleted"
                  action={deleteCategoryAction}
                  fields={{ id: category.id }}
                />
              ) : (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  disabled
                  aria-label={`Cannot delete ${category.name}: ${usage}`}
                  title={`Cannot delete: ${usage.toLowerCase()}. Reassign or remove those records first.`}
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </Button>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
