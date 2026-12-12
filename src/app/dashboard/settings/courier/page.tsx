import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import CourierSettingsForm from "./CourierSettingsForm";

export default async function CourierSettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?callbackUrl=%2Fdashboard%2Fsettings%2Fcourier");
  if (user.role !== "ADMIN" && user.role !== "SELLER") redirect("/dashboard");

  return (
    <section className="mx-auto max-w-4xl space-y-6 text-base-content">
      <header>
        <h1 className="text-2xl font-black">
          {user.role === "ADMIN" ? "Platform Courier Settings" : "Courier API Settings"}
        </h1>
        <p className="mt-1 text-sm text-base-content/60">
          Courier credentials are encrypted before they are stored. Saved values are masked and never sent back in full.
        </p>
      </header>
      <CourierSettingsForm />
    </section>
  );
}
