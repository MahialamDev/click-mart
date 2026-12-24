import type { LucideIcon } from "lucide-react";
import OrderTrendChart from "./OrderTrendChart";
import type { OrderTrendPoint, OverviewOrder } from "./overview-data";

export interface OverviewStat {
  label: string;
  value: string | number;
  icon: LucideIcon;
}

interface OverviewContentProps {
  stats: OverviewStat[];
  recentOrders: OverviewOrder[];
  trend: OrderTrendPoint[];
  showStore: boolean;
}

const formatCurrency = (amount: number) =>
  `৳${amount.toLocaleString("en-BD", { maximumFractionDigits: 0 })}`;

export default function OverviewContent({
  stats,
  recentOrders,
  trend,
  showStore,
}: OverviewContentProps) {
  return (
    <section className="space-y-6 text-base-content">
      <div
        className={`grid gap-4 sm:grid-cols-2 ${
          stats.length > 4 ? "xl:grid-cols-5" : "xl:grid-cols-4"
        }`}
      >
        {stats.map(({ label, value, icon: Icon }) => (
          <article
            key={label}
            className="flex items-center justify-between rounded-2xl border border-base-300 bg-base-100 p-5 shadow-sm"
          >
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wide text-base-content/60">
                {label}
              </p>
              <p className="mt-2 truncate text-2xl font-black">{value}</p>
            </div>
            <span className="ml-3 shrink-0 rounded-xl bg-primary/10 p-3 text-primary">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
          </article>
        ))}
      </div>

      <div className="grid gap-6 2xl:grid-cols-[minmax(0,1.5fr)_minmax(22rem,1fr)]">
        <OrderTrendChart data={trend} />

        <section className="min-w-0 overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-sm">
          <header className="border-b border-base-300 p-5">
            <h2 className="font-bold">Recent orders</h2>
            <p className="mt-1 text-xs text-base-content/60">
              The latest activity in your {showStore ? "marketplace" : "store"}.
            </p>
          </header>
          {recentOrders.length === 0 ? (
            <p className="p-6 text-sm text-base-content/60">
              No orders have been placed yet.
            </p>
          ) : (
            <div className="divide-y divide-base-300">
              {recentOrders.map((order) => (
                <article
                  key={order.id}
                  className="flex flex-wrap items-center justify-between gap-3 p-4"
                >
                  <div className="min-w-0">
                    <p className="truncate font-mono text-[11px] text-base-content/50">
                      {order.id}
                    </p>
                    <p className="mt-1 truncate text-sm font-semibold">
                      {order.user?.name ?? order.customerName ?? "Guest customer"}
                    </p>
                    {showStore && order.store && (
                      <p className="truncate text-xs text-base-content/60">
                        {order.store.name}
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <span className="badge badge-outline badge-sm">
                      {order.status}
                    </span>
                    <span className="text-sm font-bold">
                      {formatCurrency(order.totalAmount)}
                    </span>
                    <time className="text-[10px] text-base-content/50">
                      {order.createdAt.toLocaleDateString("en-BD")}
                    </time>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </section>
  );
}
