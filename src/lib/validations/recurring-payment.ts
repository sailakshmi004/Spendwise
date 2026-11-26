import { z } from "zod";

import { validateAmountInput } from "@/lib/amount";
import { parseISODate } from "@/lib/dates";

const frequencySchema = z.enum(["WEEKLY", "MONTHLY", "QUARTERLY", "YEARLY"]);

export const recurringPaymentFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(80, "Name is too long"),
  amount: z.string().superRefine((value, ctx) => {
    const error = validateAmountInput(value);
    if (error) {
      ctx.addIssue({ code: "custom", message: error });
    }
  }),
  frequency: frequencySchema,
  nextDueDate: z.string().superRefine((value, ctx) => {
    try {
      parseISODate(value);
    } catch (error) {
      ctx.addIssue({
        code: "custom",
        message: error instanceof Error ? error.message : "Enter a valid date",
      });
    }
  }),
  // Empty string means "no category".
  categoryId: z.string().trim().optional(),
});

export type RecurringPaymentFormInput = z.infer<typeof recurringPaymentFormSchema>;
export type RecurringFrequency = z.infer<typeof frequencySchema>;
