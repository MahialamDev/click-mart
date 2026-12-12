import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";
import { redirect } from "next/navigation";
import Link from "next/link";
import {
  MessageSquareText,
  Package,
  ShoppingBag,
  Store,
  Wallet,
} from "lucide-react";

export const dynamic = "force-dynamic";

const formatCurrency = (amount: number) =>
  `৳${amount.toLocaleString("en-BD", { maximumFractionDigits: 0 })}`;

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?callbackUrl=%2Fdashboard");
  if (user.role !== "ADMIN" && user.role !== "SELLER") {
    return (
      <section className="mx-auto max-w-3xl rounded-2xl border border-base-300 bg-base-100 p-8 text-base-content">
        <h1 className="text-2xl font-black">Your account</h1>
        <p className="mt-2 text-sm text-base-content/60">
          You can apply to become a seller and manage your orders here.
        </p>
        <Link href="/become-a-seller" className="btn btn-primary mt-5">
          Apply to become a seller
        </Link>
      </section>
    );
  }

  let orderWhere: Prisma.OrderWhereInput = {};
  let productWhere: Prisma.ProductWhereInput = {};
  let reviewWhere: Prisma.ReviewsWhereInput = {};
  if (user.role === "SELLER") {
    const store = await prisma.store.findUnique({
      where: { ownerId: user.id },
      select: { id: true, status: true },
    });
    if (!store || store.status !== "APPROVED") redirect("/become-a-seller");
    orderWhere = { storeId: store.id };
    productWhere = { storeId: store.id };
    reviewWhere = {
      product: { is: { store: { is: { ownerId: user.id } } } },
    };
  }

  const [productCount, orderCount, reviewCount, orderValue, recentOrders, storeCount] =
    await Promise.all([
      prisma.product.count({ where: productWhere }),
      prisma.order.count({ where: orderWhere }),
      prisma.reviews.count({ where: reviewWhere }),
      prisma.order.aggregate({
        where: { ...orderWhere, status: { not: "CANCELLED" } },
        _sum: { totalAmount: true },
      }),
      prisma.order.findMany({
        where: orderWhere,
        orderBy: { createdAt: "desc" },
        take: 5,
        select: {
          id: true,
          status: true,
          totalAmount: true,
          createdAt: true,
          customerName: true,
          user: { select: { name: true } },
          store: { select: { name: true } },
        },
      }),
      user.role === "ADMIN" ? prisma.store.count() : Promise.resolve(0),
    ]);

  const stats = [
    { label: user.role === "ADMIN" ? "All Products" : "My Products", value: productCount, icon: Package },
    { label: user.role === "ADMIN" ? "All Orders" : "Store Orders", value: orderCount, icon: ShoppingBag },
    { label: user.role === "ADMIN" ? "All Reviews" : "Product Reviews", value: reviewCount, icon: MessageSquareText },
    { label: "Gross Order Value", value: formatCurrency(orderValue._sum.totalAmount ?? 0), icon: Wallet },
    ...(user.role === "ADMIN"
      ? [{ label: "Stores", value: storeCount, icon: Store }]
      : []),
  ];

  return (
    <section className="space-y-8 text-base-content">
      <header>
        <h1 className="text-2xl font-black">
          {user.role === "ADMIN" ? "Platform Overview" : "Store Overview"}
        </h1>
        <p className="mt-1 text-sm text-base-content/60">
          Welcome back, {user.name}. Here is the current marketplace activity.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, value, icon: Icon }) => (
          <article
            key={label}
            className="flex items-center justify-between rounded-2xl border border-base-300 bg-base-100 p-5 shadow-sm"
          >
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-base-content/60">
                {label}
              </p>
              <p className="mt-2 text-2xl font-black">{value}</p>
            </div>
            <span className="rounded-xl bg-primary/10 p-3 text-primary">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
          </article>
        ))}
      </div>

      <div className="overflow-hidden rounded-2xl border border-base-300 bg-base-100">
        <div className="border-b border-base-300 p-5">
          <h2 className="font-bold">Recent Orders</h2>
        </div>
        {recentOrders.length === 0 ? (
          <p className="p-6 text-sm text-base-content/60">No orders have been placed yet.</p>
        ) : (
          <div className="divide-y divide-base-300">
            {recentOrders.map((order) => (
              <div
                key={order.id}
                className="flex flex-wrap items-center justify-between gap-3 p-4"
              >
                <div>
                  <p className="font-mono text-xs text-base-content/60">{order.id}</p>
                  <p className="mt-1 text-sm font-semibold">
                    {order.user?.name ?? order.customerName ?? "Guest customer"}
                  </p>
                  {user.role === "ADMIN" && order.store && (
                    <p className="text-xs text-base-content/60">{order.store.name}</p>
                  )}
                </div>
                <div className="flex items-center gap-4 text-sm">
                  <span className="badge badge-outline">{order.status}</span>
                  <span className="font-bold">{formatCurrency(order.totalAmount)}</span>
                  <time className="text-xs text-base-content/60">
                    {order.createdAt.toLocaleDateString()}
                  </time>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
