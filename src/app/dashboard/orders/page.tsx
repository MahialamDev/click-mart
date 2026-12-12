import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import OrdersDashboard from "./OrdersDashboard";

export default async function OrdersPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?callbackUrl=%2Fdashboard%2Forders");
  if (user.role !== "ADMIN" && user.role !== "SELLER") redirect("/dashboard");

  return (
    <section className="space-y-6 text-base-content">
      <header>
        <h1 className="text-2xl font-black">
          {user.role === "ADMIN" ? "All Orders" : "Store Orders"}
        </h1>
        <p className="mt-1 text-sm text-base-content/60">
          Review orders, update fulfillment status, and create courier consignments.
        </p>
      </header>
      <OrdersDashboard />
    </section>
  );
}
