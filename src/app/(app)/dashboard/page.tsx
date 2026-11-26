import { LayoutDashboard } from "lucide-react";
import type { Metadata } from "next";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Dashboard · SpendWise",
};

export const instant = false;

export default async function DashboardPage() {
  const user = await requireUser();
  const firstName = user.name.trim().split(/\s+/)[0] || "there";

  return (
    <>
      <PageHeader
        title={`Welcome, ${firstName}`}
        description="Your monthly income, expenses, balance and savings will appear here."
      />

      <EmptyState
        icon={LayoutDashboard}
        title="Nothing to show yet"
        description="The overview fills up once you start recording transactions."
      />
    </>
  );
}
