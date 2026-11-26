import { Target } from "lucide-react";
import type { Metadata } from "next";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";

export const metadata: Metadata = {
  title: "Savings goals · SpendWise",
};

export default function GoalsPage() {
  return (
    <>
      <PageHeader
        title="Savings goals"
        description="Targets you are saving towards and how far along you are."
      />

      <EmptyState
        icon={Target}
        title="No savings goals yet"
        description="Goals you create with a target amount and date will appear here."
      />
    </>
  );
}
