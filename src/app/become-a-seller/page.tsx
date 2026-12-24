import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ShieldCheck, Store, Users } from "lucide-react";
import SellerApplicationForm from "./SellerApplicationForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Become a Seller",
  description:
    "Open your store on ClickMart, showcase your products, and reach more customers.",
};

const sellerBenefits = [
  {
    title: "Your own storefront",
    description: "Showcase your products in a dedicated ClickMart store.",
    icon: Store,
  },
  {
    title: "Reach more customers",
    description: "Make your products discoverable to shoppers across the marketplace.",
    icon: Users,
  },
  {
    title: "Trusted seller tools",
    description: "Manage products, orders, reviews, and delivery from one dashboard.",
    icon: ShieldCheck,
  },
];

function PublicSellerLanding() {
  return (
    <section className="min-h-screen bg-base-200 px-4 py-10 text-base-content sm:px-6 sm:py-14">
      <div className="mx-auto max-w-6xl space-y-8">
        <section className="relative isolate overflow-hidden rounded-3xl bg-secondary px-6 py-10 text-secondary-content shadow-xl sm:px-10 sm:py-14 lg:px-14">
          <div
            aria-hidden="true"
            className="absolute -right-20 -top-24 -z-10 h-80 w-80 rounded-full bg-primary/15 blur-3xl"
          />
          <div className="relative max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-secondary-content/20 bg-secondary-content/10 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-primary">
              <Store size={14} aria-hidden="true" />
              Sell on ClickMart
            </span>
            <h1 className="mt-5 text-3xl font-black leading-tight sm:text-5xl">
              Grow your business with ClickMart
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-secondary-content/70 sm:text-base">
              Open your online store, showcase your products, and connect with
              shoppers. Create an account and apply to start your seller journey.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link href="/register" className="btn btn-primary gap-2">
                Create account to apply
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link
                href="/login?callbackUrl=%2Fbecome-a-seller"
                className="btn btn-outline border-secondary-content/30 text-secondary-content hover:border-secondary-content/50 hover:bg-secondary-content/10"
              >
                Sign in to continue
              </Link>
            </div>
            <p className="mt-4 text-xs text-secondary-content/55">
              Applications are reviewed before a store goes live.
            </p>
          </div>
        </section>

        <section aria-label="Seller benefits" className="grid gap-4 md:grid-cols-3">
          {sellerBenefits.map(({ title, description, icon: Icon }) => (
            <article
              key={title}
              className="rounded-2xl border border-base-300 bg-base-100 p-5 shadow-sm sm:p-6"
            >
              <span className="inline-flex rounded-xl bg-primary/10 p-3 text-primary">
                <Icon size={20} aria-hidden="true" />
              </span>
              <h2 className="mt-4 font-bold">{title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-base-content/60">
                {description}
              </p>
            </article>
          ))}
        </section>

        <section className="rounded-2xl border border-base-300 bg-base-100 p-5 shadow-sm sm:p-7">
          <h2 className="text-lg font-bold">Getting started is simple</h2>
          <ol className="mt-5 grid gap-4 sm:grid-cols-3">
            {["Create your account", "Submit your store application", "Get approved and start selling"].map(
              (step, index) => (
                <li key={step} className="flex items-center gap-3 text-sm font-medium">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/15 text-sm font-bold text-primary">
                    {index + 1}
                  </span>
                  {step}
                </li>
              ),
            )}
          </ol>
        </section>
      </div>
    </section>
  );
}

export default async function BecomeASellerPage() {
  const user = await getCurrentUser();
  if (!user) return <PublicSellerLanding />;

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
    <section className="min-h-screen bg-base-200 py-10 text-base-content">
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
    </section>
  );
}
