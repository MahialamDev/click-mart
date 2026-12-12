import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import SellerApplicationsList from "./SellerApplicationsList";

export const dynamic = "force-dynamic";

export default async function SellerApplicationsPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?callbackUrl=%2Fdashboard%2Fsellers");
  }
  if (user.role !== "ADMIN") {
    redirect("/dashboard");
  }

  const stores = await prisma.store.findMany({
    include: {
      owner: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
        },
      },
      _count: {
        select: { products: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const applications = stores.map(({ _count, ...store }) => ({
    ...store,
    createdAt: store.createdAt.toISOString(),
    updatedAt: store.updatedAt.toISOString(),
    productCount: _count.products,
  }));

  return (
    <section className="space-y-6 text-base-content">
      <header>
        <h1 className="text-2xl font-black">Seller Applications</h1>
        <p className="mt-1 text-sm text-base-content/60">
          Review store details and manage seller approval.
        </p>
      </header>
      <SellerApplicationsList applications={applications} />
    </section>
  );
}
