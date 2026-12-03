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
import {
  createCategoryAction,
  updateCategoryAction,
} from "@/lib/actions/categories";
import type { CategoryWithUsage } from "@/lib/queries/categories";
import { cn } from "@/lib/utils";
import {
  CATEGORY_COLORS,
  DEFAULT_CATEGORY_COLOR,
  categoryFormSchema,
  type CategoryFormInput,
} from "@/lib/validations/category";
import { toast } from "sonner";

type CategoryFormDialogProps = {
  trigger: React.ReactNode;
  category?: CategoryWithUsage;
};

function defaultsFor(category?: CategoryWithUsage): CategoryFormInput {
  return {
    name: category?.name ?? "",
    type: category?.type ?? "EXPENSE",
    color: category?.color ?? DEFAULT_CATEGORY_COLOR,
  };
}

export function CategoryFormDialog({ trigger, category }: CategoryFormDialogProps) {
  const router = useRouter();
  const isEdit = Boolean(category);
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<CategoryFormInput>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: defaultsFor(category),
  });

  const { errors } = form.formState;

  // useWatch can be undefined on the first render; fall back to the initial value
  // so the selected type/colour is visible immediately.
  const watchedType = useWatch({ control: form.control, name: "type" });
  const type = watchedType ?? category?.type ?? "EXPENSE";
  const watchedColor = useWatch({ control: form.control, name: "color" });
  const color = watchedColor ?? category?.color ?? DEFAULT_CATEGORY_COLOR;

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    setFormError(null);

    if (nextOpen) {
      form.reset(defaultsFor(category));
    }
  }

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null);

    startTransition(async () => {
      const result = category
        ? await updateCategoryAction(category.id, values)
        : await createCategoryAction(values);

      if (!result.ok) {
        if (result.error) {
          setFormError(result.error);
        }

        for (const [field, message] of Object.entries(result.fieldErrors ?? {})) {
          if (message) {
            form.setError(field as keyof CategoryFormInput, { message });
          }
        }
        return;
      }

      setOpen(false);
      toast.success(isEdit ? "Category updated" : "Category added");
      form.reset(defaultsFor(category));
      router.refresh();
    });
  });

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit category" : "Add category"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Rename the category or change its colour. The type cannot change."
              : "Add a category to group transactions, budgets, and payments."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} noValidate className="space-y-4">
          {formError ? (
            <Alert variant="destructive">
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="category-name">Name</Label>
            <Input
              id="category-name"
              placeholder="Pets"
              maxLength={40}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? "category-name-error" : undefined}
              {...form.register("name")}
            />
            {errors.name ? (
              <p id="category-name-error" className="text-sm text-destructive">
                {errors.name.message}
              </p>
            ) : null}
          </div>

          {isEdit && category ? (
            <p className="text-sm text-muted-foreground">
              {category.type === "INCOME" ? "Income" : "Expense"} category
            </p>
          ) : (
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
                      value={option.value}
                      checked={type === option.value}
                      onChange={() =>
                        form.setValue("type", option.value, { shouldValidate: true })
                      }
                      className="sr-only"
                    />
                    {option.label}
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Colour</legend>
            <div className="flex flex-wrap gap-2">
              {CATEGORY_COLORS.map((option) => (
                <label
                  key={option.value}
                  className={cn(
                    "cursor-pointer rounded-full p-0.5 ring-offset-2 ring-offset-background transition-shadow",
                    color === option.value
                      ? "ring-2 ring-ring"
                      : "hover:ring-2 hover:ring-border",
                  )}
                >
                  <input
                    type="radio"
                    value={option.value}
                    checked={color === option.value}
                    onChange={() =>
                      form.setValue("color", option.value, { shouldValidate: true })
                    }
                    className="sr-only"
                    aria-label={option.label}
                  />
                  <span
                    className="block size-6 rounded-full"
                    style={{ backgroundColor: option.value }}
                  />
                </label>
              ))}
            </div>
            {errors.color ? (
              <p className="text-sm text-destructive">{errors.color.message}</p>
            ) : null}
          </fieldset>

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
              {isPending ? "Saving…" : isEdit ? "Save changes" : "Add category"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
