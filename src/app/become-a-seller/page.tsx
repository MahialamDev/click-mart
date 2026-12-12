import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import SellerApplicationForm from "./SellerApplicationForm";

export const dynamic = "force-dynamic";

export default async function BecomeASellerPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?callbackUrl=%2Fbecome-a-seller");
  }

  const application = await prisma.store.findUnique({
    where: { ownerId: user.id },
    select: {
      id: true,
      name: true,
      slug: true,
      logo: true,
      banner: true,
      description: true,
      phone: true,
      address: true,
      status: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  return (
    <main className="min-h-screen bg-base-200 py-10 text-base-content">
      <div className="mx-auto max-w-3xl space-y-6 px-4 sm:px-6">
        <header className="space-y-2">
          <p className="text-sm font-semibold uppercase tracking-wide text-primary">
            Sell on ClickMart
          </p>
          <h1 className="text-3xl font-black">Become a Seller</h1>
          <p className="text-base-content/70">
            Apply to open your store and reach ClickMart customers.
          </p>
        </header>
        <SellerApplicationForm
          canApply={user.role === "USER"}
          initialApplication={
            application
              ? {
                  ...application,
                  createdAt: application.createdAt.toISOString(),
                  updatedAt: application.updatedAt.toISOString(),
                }
              : null
          }
        />
      </div>
    </main>
  );
}
