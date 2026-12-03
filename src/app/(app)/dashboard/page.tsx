import { ArrowLeftRight, PieChart, Repeat, TrendingUp } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { CategoryChart } from "@/components/dashboard/category-chart";
import { MonthPicker } from "@/components/shared/month-picker";
import { RecentTransactions } from "@/components/dashboard/recent-transactions";
import { SummaryCards, type SummaryItem } from "@/components/shared/summary-cards";
import { TrendChart } from "@/components/dashboard/trend-chart";
import { UpcomingBills } from "@/components/dashboard/upcoming-bills";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { formatMonthLabel, resolveMonthParam } from "@/lib/dates";
import {
  getAllTimeBalance,
  getCategoryBreakdown,
  getMonthlyTrend,
  getSavingsTotal,
} from "@/lib/queries/dashboard";
import { getUpcomingBills } from "@/lib/queries/recurring-payments";
import {
  getRecentTransactions,
  getTransactionSummary,
} from "@/lib/queries/transactions";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Dashboard · SpendWise",
};

export const instant = false;

const TREND_MONTHS = 6;
const RECENT_LIMIT = 6;

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const user = await requireUser();
  const month = resolveMonthParam((await searchParams).month);

  const [summary, balance, savings, breakdown, trend, recent, upcoming] =
    await Promise.all([
      getTransactionSummary(user.id, { month }),
      getAllTimeBalance(user.id),
      getSavingsTotal(user.id),
      getCategoryBreakdown(user.id, month),
      getMonthlyTrend(user.id, month, TREND_MONTHS),
      getRecentTransactions(user.id, RECENT_LIMIT),
      getUpcomingBills(user.id, 5),
    ]);

  const monthLabel = formatMonthLabel(month);

  const summaryItems: SummaryItem[] = [
    {
      label: "Income",
      value: summary.income,
      hint: monthLabel,
      className: "text-emerald-700 dark:text-emerald-400",
    },
    { label: "Expenses", value: summary.expense, hint: monthLabel },
    { label: "Current balance", value: balance, hint: "All time" },
    { label: "Savings", value: savings, hint: "Across all goals" },
  ];

  // Charts need numbers for scaling. The source values are Decimal strings;
  // these conversions are display-only and never feed back into calculations.
  const trendData = trend.map((point) => ({
    label: point.label,
    income: Number(point.income),
    expense: Number(point.expense),
  }));
  const hasTrendData = trend.some(
    (point) => Number(point.income) > 0 || Number(point.expense) > 0,
  );

  const breakdownData = breakdown.map((slice) => ({
    name: slice.name,
    amount: Number(slice.amount),
    color: slice.color,
    percentage: slice.percentage,
  }));

  return (
    <>
      <PageHeader
        title="Dashboard"
        description={`Overview for ${monthLabel}`}
        actions={<MonthPicker month={month} action="/dashboard" id="dashboard-month" />}
      />

      <div className="space-y-6">
        <SummaryCards items={summaryItems} />

        <div className="grid gap-4 lg:grid-cols-5">
          <section className="rounded-xl border bg-background p-4 lg:col-span-3">
            <h2 className="text-sm font-semibold">Income vs expenses</h2>
            <p className="text-xs text-muted-foreground">Last {TREND_MONTHS} months</p>
            <div className="mt-4">
              {hasTrendData ? (
                <TrendChart data={trendData} />
              ) : (
                <EmptyState
                  icon={TrendingUp}
                  title="No activity yet"
                  description="Add income or expenses to see the trend."
                />
              )}
            </div>
          </section>

          <section className="rounded-xl border bg-background p-4 lg:col-span-2">
            <h2 className="text-sm font-semibold">Spending by category</h2>
            <p className="text-xs text-muted-foreground">{monthLabel}</p>
            <div className="mt-4">
              {breakdownData.length > 0 ? (
                <CategoryChart data={breakdownData} />
              ) : (
                <EmptyState
                  icon={PieChart}
                  title="No expenses"
                  description="No expenses recorded for this month."
                />
              )}
            </div>
          </section>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <section className="rounded-xl border bg-background p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold">Recent transactions</h2>
                <p className="text-xs text-muted-foreground">Latest activity</p>
              </div>
              <Button asChild variant="ghost" size="sm">
                <Link href="/transactions">View all</Link>
              </Button>
            </div>

            <div className="mt-2">
              {recent.length > 0 ? (
                <RecentTransactions items={recent} />
              ) : (
                <EmptyState
                  icon={ArrowLeftRight}
                  title="No transactions yet"
                  description="Add your first transaction to get started."
                  action={
                    <Button asChild size="sm">
                      <Link href="/transactions">Go to transactions</Link>
                    </Button>
                  }
                />
              )}
            </div>
          </section>

          <section className="rounded-xl border bg-background p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold">Upcoming bills</h2>
                <p className="text-xs text-muted-foreground">Next payments</p>
              </div>
              <Button asChild variant="ghost" size="sm">
                <Link href="/recurring">View all</Link>
              </Button>
            </div>

            <div className="mt-2">
              {upcoming.length > 0 ? (
                <UpcomingBills items={upcoming} />
              ) : (
                <EmptyState
                  icon={Repeat}
                  title="No upcoming bills"
                  description="Add a recurring payment to see it here."
                  action={
                    <Button asChild size="sm" variant="outline">
                      <Link href="/recurring">Go to recurring</Link>
                    </Button>
                  }
                />
              )}
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
