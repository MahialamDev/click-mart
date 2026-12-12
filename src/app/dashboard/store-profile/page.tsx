import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import StoreProfileForm from "./StoreProfileForm";

export const dynamic = "force-dynamic";

export default async function StoreProfilePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?callbackUrl=%2Fdashboard%2Fstore-profile");
  if (user.role !== "SELLER") redirect("/dashboard");

  const store = await prisma.store.findUnique({
    where: { ownerId: user.id },
    select: {
      name: true,
      slug: true,
      logo: true,
      banner: true,
      description: true,
      phone: true,
      address: true,
      status: true,
    },
  });
  if (!store || store.status !== "APPROVED") redirect("/become-a-seller");

  return (
    <section className="mx-auto max-w-4xl space-y-6 text-base-content">
      <header>
        <h1 className="text-2xl font-black">Store Profile</h1>
        <p className="mt-1 text-sm text-base-content/60">
          Update how customers see {store.name} on ClickMart.
        </p>
      </header>
      <StoreProfileForm initialStore={store} />
    </section>
  );
}
