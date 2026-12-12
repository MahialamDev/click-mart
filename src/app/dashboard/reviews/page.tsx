import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import type { Review } from "@/types/product";
import { redirect } from "next/navigation";
import ReviewsManager from "./ReviewsManager";

export const dynamic = "force-dynamic";

export default async function DashboardReviewsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?callbackUrl=%2Fdashboard%2Freviews");
  if (user.role !== "ADMIN" && user.role !== "SELLER") redirect("/dashboard");

  const where =
    user.role === "SELLER"
      ? {
          product: {
            is: {
              store: {
                is: { ownerId: user.id, status: "APPROVED" as const },
              },
            },
          },
        }
      : {};

  if (user.role === "SELLER") {
    const store = await prisma.store.findUnique({
      where: { ownerId: user.id },
      select: { id: true, status: true },
    });
    if (!store || store.status !== "APPROVED") redirect("/become-a-seller");
  }

  const reviews = await prisma.reviews.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      user: { select: { id: true, name: true, imageUrl: true, role: true } },
      product: {
        select: {
          title: true,
          store: { select: { name: true } },
        },
      },
      replies: {
        orderBy: { createdAt: "asc" },
        include: {
          user: { select: { id: true, name: true, imageUrl: true, role: true } },
        },
      },
    },
  });

  const entries = reviews.map(({ product, user: reviewUser, replies, ...review }) => ({
    productTitle: product.title,
    storeName: product.store?.name ?? null,
    review: {
      ...review,
      createdAt: review.createdAt.toISOString(),
      updatedAt: review.updatedAt.toISOString(),
      isVerifiedPurchase: false,
      user: reviewUser ?? {
        id: "deleted-user",
        name: "Deleted user",
        imageUrl: null,
        role: "USER",
      },
      replies: replies.map((reply) => ({
        ...reply,
        createdAt: reply.createdAt.toISOString(),
        updatedAt: reply.updatedAt.toISOString(),
      })),
    } satisfies Review,
  }));

  return (
    <section className="space-y-6 text-base-content">
      <header>
        <h1 className="text-2xl font-black">
          {user.role === "ADMIN" ? "All Product Reviews" : "Product Reviews"}
        </h1>
        <p className="mt-1 text-sm text-base-content/60">
          {user.role === "ADMIN"
            ? "Review customer feedback across the marketplace."
            : "Review feedback on products in your store and respond officially."}
        </p>
      </header>
      <ReviewsManager
        entries={entries}
        currentUserId={user.id}
        isAdmin={user.role === "ADMIN"}
      />
    </section>
  );
}
