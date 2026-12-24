import Link from "next/link";
import { connection } from "next/server";
import { Flame, Tag } from "lucide-react";
import ProductCard from "@/components/products/cards/ProductCard";
import axiosInstance from "@/Hooks/axiosInstance";
import type { ApiResponse } from "@/lib/api-response";
import type { Product } from "@/types/product";

function getDiscountPercent(product: Product): number {
  if (!product.originalPrice || product.originalPrice <= product.price) return 0;
  return Math.round(
    ((product.originalPrice - product.price) / product.originalPrice) * 100,
  );
}

export default async function DealsPage() {
  await connection();

  let products: Product[] = [];
  let loadError = false;

  try {
    const response = await axiosInstance.get<ApiResponse<Product[]>>(
      "/products?inStock=true&sort=rating&limit=100",
    );
    if (response.data.success && Array.isArray(response.data.data)) {
      products = response.data.data
        .filter(
          (product) =>
            product.originalPrice !== null &&
            product.originalPrice > product.price,
        )
        .sort(
          (first, second) =>
            getDiscountPercent(second) - getDiscountPercent(first),
        );
    } else {
      loadError = true;
      console.error("Product API returned an unsuccessful hot-deals response.");
    }
  } catch (error) {
    loadError = true;
    console.error("Failed to load hot deals:", error);
  }

  const maximumDiscount = products.reduce(
    (maximum, product) => Math.max(maximum, getDiscountPercent(product)),
    0,
  );

  return (
    <div className="min-h-screen bg-base-100 py-10">
      <div className="mx-auto max-w-7xl space-y-8 px-4 sm:px-6 lg:px-8">
        <section className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-secondary p-8 text-secondary-content shadow-xl sm:p-12 md:flex-row md:items-center">
          <div className="max-w-2xl space-y-3">
            <span className="flex w-fit items-center gap-1 rounded-full bg-secondary-content/10 px-3 py-1 text-xs font-bold uppercase tracking-wider">
              <Flame className="h-4 w-4 fill-current" aria-hidden="true" />
              Live product deals
            </span>
            <h1 className="text-3xl font-black sm:text-5xl">Hot Deals</h1>
            <p className="text-sm text-secondary-content/80">
              Browse in-stock products currently listed below their original
              price. Offers update as the catalog changes.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-3 rounded-2xl border border-secondary-content/20 bg-secondary-content/10 p-5">
            <Tag className="h-6 w-6 text-primary" aria-hidden="true" />
            <div>
              <p className="text-2xl font-black">
                {products.length > 0 ? `Up to ${maximumDiscount}% off` : "Deals"}
              </p>
              <p className="text-sm text-secondary-content/70">
                {loadError
                  ? "Deals are temporarily unavailable"
                  : `${products.length} in-stock ${products.length === 1 ? "deal" : "deals"}`}
              </p>
            </div>
          </div>
        </section>

        <section aria-labelledby="deal-products-heading">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="deal-products-heading" className="text-2xl font-black">
                Current offers
              </h2>
              <p className="mt-1 text-sm text-base-content/60">
                Real savings from products available right now
              </p>
            </div>
            <Link href="/products" className="link link-primary text-sm">
              Browse all products
            </Link>
          </div>

          {loadError ? (
            <div role="alert" className="rounded-2xl border border-error/30 bg-base-200 p-8 text-center">
              <h3 className="text-lg font-bold">Deals could not be loaded</h3>
              <p className="mt-2 text-sm text-base-content/60">
                Please try again in a moment.
              </p>
            </div>
          ) : products.length > 0 ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-base-300 bg-base-200 p-10 text-center">
              <Tag className="mx-auto h-10 w-10 text-primary" aria-hidden="true" />
              <h3 className="mt-4 text-lg font-bold">No discounted products right now</h3>
              <p className="mt-2 text-sm text-base-content/60">
                Check back soon or explore the full product collection.
              </p>
              <Link href="/products" className="btn btn-primary mt-5">
                Shop products
              </Link>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}