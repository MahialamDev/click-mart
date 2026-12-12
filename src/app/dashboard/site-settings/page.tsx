import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { defaultSiteSettings } from "@/types/site-settings";
import { redirect } from "next/navigation";
import SiteSettingsForm from "./SiteSettingsForm";

export const dynamic = "force-dynamic";

export default async function SiteSettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?callbackUrl=%2Fdashboard%2Fsite-settings");
  if (user.role !== "ADMIN") redirect("/dashboard");

  const settings = await prisma.siteSettings.findUnique({
    where: { id: "default" },
  });

  return (
    <section className="mx-auto max-w-4xl space-y-6 text-base-content">
      <header>
        <h1 className="text-2xl font-black">Website Customizer</h1>
        <p className="mt-1 text-sm text-base-content/60">
          Update your storefront branding and contact details without changing code.
        </p>
      </header>
      <SiteSettingsForm
        initialSettings={settings ?? defaultSiteSettings}
      />
    </section>
  );
}
