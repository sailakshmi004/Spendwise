import { ArrowLeftRight } from "lucide-react";
import type { Metadata } from "next";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";

export const metadata: Metadata = {
  title: "Transactions · SpendWise",
};

export default function TransactionsPage() {
  return (
    <>
      <PageHeader
        title="Transactions"
        description="Every income and expense you record, newest first."
      />

      <EmptyState
        icon={ArrowLeftRight}
        title="No transactions yet"
        description="Income and expenses you record will appear here."
      />
    </>
  );
}
