"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { OrderTrendPoint } from "./overview-data";

interface OrderTrendChartProps {
  data: OrderTrendPoint[];
}

const formatCurrency = (amount: number) =>
  `৳${amount.toLocaleString("en-BD", { maximumFractionDigits: 0 })}`;

const formatCompactCurrency = (amount: number) =>
  amount >= 1000 ? `৳${(amount / 1000).toFixed(0)}k` : `৳${amount}`;

export default function OrderTrendChart({ data }: OrderTrendChartProps) {
  const hasOrders = data.some((point) => point.orders > 0);

  return (
    <section className="min-w-0 overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-sm">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-base-300 p-5">
        <div>
          <h2 className="font-bold text-base-content">Order trends</h2>
          <p className="mt-1 text-xs text-base-content/60">
            Daily revenue and order volume
          </p>
        </div>
        <span className="badge badge-outline">Last 7 days</span>
      </header>

      <div
        className="h-72 w-full p-3 sm:p-5"
        role="img"
        aria-label="Area chart of daily revenue and order volume for the last seven days"
      >
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--color-primary)" stopOpacity={0.38} />
                <stop offset="95%" stopColor="var(--color-primary)" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid
              vertical={false}
              stroke="var(--color-base-300)"
              strokeDasharray="4 4"
            />
            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              tick={{ fill: "var(--color-base-content)", fontSize: 11 }}
              tickMargin={10}
            />
            <YAxis
              yAxisId="revenue"
              axisLine={false}
              tickLine={false}
              tick={{ fill: "var(--color-base-content)", fontSize: 10 }}
              tickFormatter={formatCompactCurrency}
              width={58}
            />
            <YAxis
              yAxisId="orders"
              orientation="right"
              axisLine={false}
              tickLine={false}
              tick={{ fill: "var(--color-base-content)", fontSize: 10 }}
              allowDecimals={false}
              width={28}
            />
            <Tooltip
              labelFormatter={(label) => label}
              formatter={(value, name) =>
                name === "Revenue"
                  ? [formatCurrency(Number(value)), "Revenue"]
                  : [Number(value), "Orders"]
              }
              contentStyle={{
                backgroundColor: "var(--color-base-100)",
                border: "1px solid var(--color-base-300)",
                borderRadius: "12px",
                color: "var(--color-base-content)",
              }}
              labelStyle={{ color: "var(--color-base-content)", fontWeight: 600 }}
            />
            <Legend
              verticalAlign="top"
              align="right"
              height={30}
              iconType="circle"
              wrapperStyle={{ fontSize: "11px" }}
            />
            <Area
              yAxisId="revenue"
              name="Revenue"
              type="monotone"
              dataKey="revenue"
              stroke="var(--color-primary)"
              strokeWidth={2.5}
              fill="url(#revenueFill)"
              activeDot={{ r: 5, strokeWidth: 0 }}
            />
            <Line
              yAxisId="orders"
              name="Orders"
              type="monotone"
              dataKey="orders"
              stroke="var(--color-info)"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {!hasOrders && (
        <p className="px-5 pb-4 text-center text-xs text-base-content/50">
          No orders recorded in the last 7 days.
        </p>
      )}
    </section>
  );
}
