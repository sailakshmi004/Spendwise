import type { TransactionType } from "../generated/prisma/client";

/**
 * Categories every new account starts with.
 *
 * Categories are per user (rows carry userId), so this list is copied into the
 * new user's account during registration. `icon` stores a Lucide icon name and
 * `color` a hex value used by charts and badges.
 */

export type DefaultCategory = {
  name: string;
  type: TransactionType;
  icon: string;
  color: string;
};

export const DEFAULT_CATEGORIES: readonly DefaultCategory[] = [
  // Income
  { name: "Salary", type: "INCOME", icon: "briefcase", color: "#16a34a" },
  { name: "Freelance", type: "INCOME", icon: "laptop", color: "#0d9488" },
  { name: "Investments", type: "INCOME", icon: "trending-up", color: "#2563eb" },
  { name: "Other Income", type: "INCOME", icon: "plus-circle", color: "#7c3aed" },

  // Expenses
  { name: "Rent & Housing", type: "EXPENSE", icon: "home", color: "#dc2626" },
  { name: "Groceries", type: "EXPENSE", icon: "shopping-basket", color: "#ea580c" },
  { name: "Dining Out", type: "EXPENSE", icon: "utensils", color: "#f59e0b" },
  { name: "Transport", type: "EXPENSE", icon: "car", color: "#ca8a04" },
  { name: "Utilities", type: "EXPENSE", icon: "zap", color: "#0891b2" },
  { name: "Health", type: "EXPENSE", icon: "heart-pulse", color: "#e11d48" },
  { name: "Education", type: "EXPENSE", icon: "graduation-cap", color: "#4f46e5" },
  { name: "Shopping", type: "EXPENSE", icon: "shopping-bag", color: "#db2777" },
  { name: "Entertainment", type: "EXPENSE", icon: "clapperboard", color: "#9333ea" },
  { name: "Insurance", type: "EXPENSE", icon: "shield", color: "#475569" },
  { name: "EMI & Loans", type: "EXPENSE", icon: "landmark", color: "#b91c1c" },
  { name: "Travel", type: "EXPENSE", icon: "plane", color: "#0284c7" },
  { name: "Gifts & Donations", type: "EXPENSE", icon: "gift", color: "#c026d3" },
  { name: "Other Expense", type: "EXPENSE", icon: "circle-ellipsis", color: "#64748b" },
] as const;
