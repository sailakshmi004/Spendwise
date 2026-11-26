import { z } from "zod";

import { validateAmountInput } from "@/lib/amount";
import { monthStart } from "@/lib/dates";

export const budgetFormSchema = z.object({
  categoryId: z.string().trim().min(1, "Choose a category"),
  month: z.string().superRefine((value, ctx) => {
    try {
      monthStart(value);
    } catch (error) {
      ctx.addIssue({
        code: "custom",
        message: error instanceof Error ? error.message : "Choose a valid month",
      });
    }
  }),
  amount: z.string().superRefine((value, ctx) => {
    const error = validateAmountInput(value);
    if (error) {
      ctx.addIssue({ code: "custom", message: error });
    }
  }),
});

export type BudgetFormInput = z.infer<typeof budgetFormSchema>;
