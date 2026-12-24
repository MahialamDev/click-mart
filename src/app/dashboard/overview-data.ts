import { Prisma } from "@/generated/prisma/client";
import prisma from "@/lib/prisma";

export interface OrderTrendPoint {
  day: string;
  label: string;
  orders: number;
  revenue: number;
}

export interface OverviewOrder {
  id: string;
  status: string;
  totalAmount: number;
  createdAt: Date;
  customerName: string | null;
  user: { name: string | null } | null;
  store: { name: string } | null;
}

interface OrderTrendRow {
  day: string;
  orders: number;
  revenue: number;
}

export async function getOverviewData(storeId?: string) {
  const orderWhere: Prisma.OrderWhereInput = storeId ? { storeId } : {};
  const productWhere: Prisma.ProductWhereInput = storeId ? { storeId } : {};
  const reviewWhere: Prisma.ReviewsWhereInput = storeId
    ? { product: { is: { store: { is: { id: storeId } } } } }
    : {};

  const today = new Date();
  const startDate = new Date(
    Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - 6),
  );
  const endDate = new Date(startDate);
  endDate.setUTCDate(endDate.getUTCDate() + 7);
  const storeCondition = storeId
    ? Prisma.sql`AND "storeId" = ${storeId}`
    : Prisma.empty;

  const [
    productCount,
    orderCount,
    reviewCount,
    orderValue,
    recentOrders,
    storeCount,
    trendRows,
  ] = await Promise.all([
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
    storeId ? Promise.resolve(null) : prisma.store.count(),
    prisma.$queryRaw<OrderTrendRow[]>(Prisma.sql`
      SELECT
        to_char("createdAt" AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS day,
        COUNT(*)::int AS orders,
        COALESCE(
          SUM("totalAmount") FILTER (WHERE "status" <> 'CANCELLED'),
          0
        )::float8 AS revenue
      FROM "Order"
      WHERE "createdAt" >= ${startDate}
        AND "createdAt" < ${endDate}
        ${storeCondition}
      GROUP BY 1
      ORDER BY 1 ASC
    `),
  ]);

  const trendsByDay = new Map(trendRows.map((row) => [row.day, row]));
  const trend = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(startDate);
    date.setUTCDate(date.getUTCDate() + index);
    const day = date.toISOString().slice(0, 10);
    const row = trendsByDay.get(day);

    return {
      day,
      label: date.toLocaleDateString("en-BD", {
        weekday: "short",
        day: "numeric",
        timeZone: "UTC",
      }),
      orders: row?.orders ?? 0,
      revenue: row?.revenue ?? 0,
    };
  });

  return {
    productCount,
    orderCount,
    reviewCount,
    orderValue: orderValue._sum.totalAmount ?? 0,
    recentOrders,
    storeCount,
    trend,
  };
}
