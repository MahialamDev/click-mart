import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import AdminOverview from "./AdminOverview";
import SellerOverview from "./SellerOverview";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?callbackUrl=%2Fdashboard");

  if (user.role === "ADMIN") return <AdminOverview />;
  if (user.role === "SELLER") return <SellerOverview userId={user.id} />;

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
