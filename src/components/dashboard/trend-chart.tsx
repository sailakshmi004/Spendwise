"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { formatINRCompact, formatINRNumber } from "@/lib/format";

export type TrendChartPoint = {
  label: string;
  income: number;
  expense: number;
};

/** Values arrive as numbers for display only; the source totals are Decimal strings. */
export function TrendChart({ data }: { data: TrendChartPoint[] }) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
          accessibilityLayer
        >
          <CartesianGrid vertical={false} strokeDasharray="3 3" className="stroke-border" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 12 }} />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={62}
            tick={{ fontSize: 12 }}
            tickFormatter={formatINRCompact}
          />
          <Tooltip
            formatter={(value) => formatINRNumber(Number(value))}
            cursor={{ fill: "var(--color-muted)" }}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar
            dataKey="income"
            name="Income"
            fill="#16a34a"
            radius={[4, 4, 0, 0]}
            isAnimationActive={false}
          />
          <Bar
            dataKey="expense"
            name="Expense"
            fill="#dc2626"
            radius={[4, 4, 0, 0]}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
