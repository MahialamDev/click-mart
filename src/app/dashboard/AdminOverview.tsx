import {
  MessageSquareText,
  Package,
  ShoppingBag,
  Store,
  Wallet,
} from "lucide-react";
import OverviewContent from "./OverviewContent";
import type { OverviewStat } from "./OverviewContent";
import { getOverviewData } from "./overview-data";

const formatCurrency = (amount: number) =>
  `৳${amount.toLocaleString("en-BD", { maximumFractionDigits: 0 })}`;

export default async function AdminOverview() {
  const data = await getOverviewData();
  const stats: OverviewStat[] = [
    { label: "All Products", value: data.productCount, icon: Package },
    { label: "All Orders", value: data.orderCount, icon: ShoppingBag },
    { label: "All Reviews", value: data.reviewCount, icon: MessageSquareText },
    { label: "Order Revenue", value: formatCurrency(data.orderValue), icon: Wallet },
    { label: "Stores", value: data.storeCount ?? 0, icon: Store },
  ];

  return (
    <OverviewContent
      stats={stats}
      recentOrders={data.recentOrders}
      trend={data.trend}
      showStore
    />
  );
}
