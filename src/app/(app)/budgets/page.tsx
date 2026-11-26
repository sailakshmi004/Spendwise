import { PiggyBank } from "lucide-react";
import type { Metadata } from "next";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";

export const metadata: Metadata = {
  title: "Budgets · SpendWise",
};

export default function BudgetsPage() {
  return (
    <>
      <PageHeader
        title="Budgets"
        description="Monthly spending limits per category and how much is left."
      />

      <EmptyState
        icon={PiggyBank}
        title="No budgets yet"
        description="Budgets you set for a category and month will appear here."
      />
    </>
  );
}
