import { z } from "zod";

/**
 * Preset palette. Colours are stored as hex and used by charts and badges.
 * Labels double as accessible names for the colour swatches.
 */
export const CATEGORY_COLORS = [
  { value: "#16a34a", label: "Green" },
  { value: "#0d9488", label: "Teal" },
  { value: "#2563eb", label: "Blue" },
  { value: "#7c3aed", label: "Violet" },
  { value: "#db2777", label: "Pink" },
  { value: "#dc2626", label: "Red" },
  { value: "#ea580c", label: "Orange" },
  { value: "#f59e0b", label: "Amber" },
  { value: "#0891b2", label: "Cyan" },
  { value: "#64748b", label: "Slate" },
] as const;

export const DEFAULT_CATEGORY_COLOR = CATEGORY_COLORS[0].value;

export const categoryFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(40, "Name must be at most 40 characters"),
  type: z.enum(["INCOME", "EXPENSE"]),
  // Empty means "no colour". Anything else must be a 6-digit hex value.
  color: z
    .string()
    .trim()
    .refine((value) => value === "" || /^#[0-9a-fA-F]{6}$/.test(value), {
      message: "Choose a valid colour",
    })
    .optional(),
});

export type CategoryFormInput = z.infer<typeof categoryFormSchema>;
