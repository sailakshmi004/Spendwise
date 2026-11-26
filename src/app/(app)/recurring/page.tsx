import { Repeat } from "lucide-react";
import type { Metadata } from "next";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";

export const metadata: Metadata = {
  title: "Recurring payments · SpendWise",
};

export default function RecurringPage() {
  return (
    <>
      <PageHeader
        title="Recurring payments"
        description="Bills that repeat, with their next due date."
      />

      <EmptyState
        icon={Repeat}
        title="No recurring payments yet"
        description="Payments you add with a due date and frequency will appear here."
      />
    </>
  );
}
