import { z } from "zod";

export const IMPORT_ROW_LIMIT = 2000;

export const importRowSchema = z.object({
  date: z.string().max(20),
  amount: z.string().max(30),
  type: z.enum(["INCOME", "EXPENSE"]),
  description: z.string().max(400).optional(),
  categoryName: z.string().max(80).optional(),
});

export const importRequestSchema = z.object({
  // Required only when the file contains rows of that type.
  expenseCategoryId: z.string().max(40).optional(),
  incomeCategoryId: z.string().max(40).optional(),
  rows: z.array(importRowSchema).min(1).max(IMPORT_ROW_LIMIT),
});

export type ImportRowInput = z.infer<typeof importRowSchema>;
export type ImportRequestInput = z.infer<typeof importRequestSchema>;
