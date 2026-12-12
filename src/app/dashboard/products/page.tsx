import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import Link from "next/link";
import { redirect } from "next/navigation";
import ProductCard from "./ProductCard";
import type { Product } from "@/types/product";

export const dynamic = "force-dynamic";

export default async function DashboardProductsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?callbackUrl=%2Fdashboard%2Fproducts");
  if (user.role !== "ADMIN" && user.role !== "SELLER") redirect("/dashboard");

  let where = {};
  if (user.role === "SELLER") {
    const store = await prisma.store.findUnique({
      where: { ownerId: user.id },
      select: { id: true, status: true },
    });
    if (!store || store.status !== "APPROVED") redirect("/become-a-seller");
    where = { storeId: store.id };
  }

  const records = await prisma.product.findMany({
    where,
    include: {
      category: true,
      images: { orderBy: { sortOrder: "asc" } },
      colors: true,
      features: { orderBy: { sortOrder: "asc" } },
      addedBy: { select: { id: true, name: true, email: true } },
      store: {
        select: { id: true, name: true, slug: true, logo: true, status: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const products: Product[] = records.map((product) => ({
    ...product,
    createdAt: product.createdAt.toISOString(),
    updatedAt: product.updatedAt.toISOString(),
    category: {
      ...product.category,
      createdAt: product.category.createdAt.toISOString(),
      updatedAt: product.category.updatedAt.toISOString(),
    },
    images: product.images.map((image) => ({
      ...image,
      createdAt: image.createdAt.toISOString(),
      updatedAt: image.updatedAt.toISOString(),
    })),
    colors: product.colors.map((color) => ({
      ...color,
      createdAt: color.createdAt.toISOString(),
      updatedAt: color.updatedAt.toISOString(),
    })),
    features: product.features.map((feature) => ({
      ...feature,
      createdAt: feature.createdAt.toISOString(),
      updatedAt: feature.updatedAt.toISOString(),
    })),
  }));

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">
            {user.role === "ADMIN" ? "All Products" : "My Products"}
          </h1>
          <p className="text-sm opacity-60">
            {user.role === "SELLER"
              ? "Manage products in your store."
              : "Manage products across all stores."}
          </p>
        </div>
        <Link href="/dashboard/products/add-products" className="btn btn-primary">
          + Add Product
        </Link>
      </header>

      <p className="text-sm opacity-70">Total Products: {products.length}</p>

      {products.length > 0 ? (
        <div className="grid grid-cols-1 gap-5">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <div className="flex min-h-60 items-center justify-center rounded-box border border-dashed border-base-300 bg-base-100">
          <div className="text-center">
            <h2 className="text-lg font-semibold">No products found</h2>
            <p className="text-sm opacity-60">Add your first product to get started.</p>
          </div>
        </div>
      )}
    </div>
  );
}
