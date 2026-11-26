import { z } from "zod";

import { validateAmountInput } from "@/lib/amount";
import { parseISODate } from "@/lib/dates";

export const savingsGoalFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(80, "Name is too long"),
  targetAmount: z.string().superRefine((value, ctx) => {
    const error = validateAmountInput(value);
    if (error) {
      ctx.addIssue({ code: "custom", message: error });
    }
  }),
  savedAmount: z.string().superRefine((value, ctx) => {
    // A goal can start with nothing saved, so zero is allowed here.
    const error = validateAmountInput(value, { allowZero: true });
    if (error) {
      ctx.addIssue({ code: "custom", message: error });
    }
  }),
  targetDate: z.string().superRefine((value, ctx) => {
    try {
      parseISODate(value);
    } catch (error) {
      ctx.addIssue({
        code: "custom",
        message: error instanceof Error ? error.message : "Enter a valid date",
      });
    }
  }),
});

export type SavingsGoalFormInput = z.infer<typeof savingsGoalFormSchema>;
