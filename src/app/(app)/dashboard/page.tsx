import type { Metadata } from "next";

import { requireUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Dashboard · SpendWise",
};

export const instant = false;

export default async function DashboardPage() {
  const user = await requireUser();

  return (
    <section className="space-y-2">
      <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
      <p className="text-sm text-muted-foreground">
        Signed in as {user.email}. Transactions, budgets, savings goals, and charts arrive
        in the next phases.
      </p>
    </section>
  );
}
