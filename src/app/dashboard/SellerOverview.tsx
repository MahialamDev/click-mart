import { redirect } from "next/navigation";
import { MessageSquareText, Package, ShoppingBag, Wallet } from "lucide-react";
import prisma from "@/lib/prisma";
import OverviewContent from "./OverviewContent";
import type { OverviewStat } from "./OverviewContent";
import { getOverviewData } from "./overview-data";

const formatCurrency = (amount: number) =>
  `৳${amount.toLocaleString("en-BD", { maximumFractionDigits: 0 })}`;

export default async function SellerOverview({
  userId,
}: {
  userId: string;
}) {
  const store = await prisma.store.findUnique({
    where: { ownerId: userId },
    select: { id: true, status: true },
  });
  if (!store || store.status !== "APPROVED") redirect("/become-a-seller");

  const data = await getOverviewData(store.id);
  const stats: OverviewStat[] = [
    { label: "My Products", value: data.productCount, icon: Package },
    { label: "Store Orders", value: data.orderCount, icon: ShoppingBag },
    { label: "Product Reviews", value: data.reviewCount, icon: MessageSquareText },
    { label: "Order Revenue", value: formatCurrency(data.orderValue), icon: Wallet },
  ];

  return (
    <OverviewContent
      stats={stats}
      recentOrders={data.recentOrders}
      trend={data.trend}
      showStore={false}
    />
  );
}
