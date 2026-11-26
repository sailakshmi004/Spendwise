import { z } from "zod";

import { validateAmountInput } from "@/lib/amount";
import { parseISODate } from "@/lib/dates";

const transactionTypeSchema = z.enum(["INCOME", "EXPENSE"]);

export const transactionFormSchema = z.object({
  type: transactionTypeSchema,
  amount: z.string().superRefine((value, ctx) => {
    const error = validateAmountInput(value);
    if (error) {
      ctx.addIssue({ code: "custom", message: error });
    }
  }),
  categoryId: z.string().trim().min(1, "Choose a category"),
  date: z.string().superRefine((value, ctx) => {
    try {
      parseISODate(value);
    } catch (error) {
      ctx.addIssue({
        code: "custom",
        message: error instanceof Error ? error.message : "Enter a valid date",
      });
    }
  }),
  description: z
    .string()
    .trim()
    .max(200, "Description must be at most 200 characters")
    .optional(),
});

export type TransactionFormInput = z.infer<typeof transactionFormSchema>;
export type TransactionType = z.infer<typeof transactionTypeSchema>;
