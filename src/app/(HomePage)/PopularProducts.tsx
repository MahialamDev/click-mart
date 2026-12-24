import Link from "next/link";
import { PhoneCall, ShieldCheck, Smile, Tag, Truck } from "lucide-react";
import ProductCard from "@/components/products/cards/ProductCard";
import axiosInstance from "@/Hooks/axiosInstance";
import type { ApiResponse } from "@/lib/api-response";
import type { Product } from "@/types/product";
import { connection } from "next/server";

const services = [
  { icon: Truck, title: "Fast Delivery", desc: "Get your order delivered to your doorstep" },
  { icon: PhoneCall, title: "24/7 Call Support", desc: "We are here whenever you need help" },
  { icon: ShieldCheck, title: "Quality Products", desc: "Shop with confidence at ClickMart" },
  { icon: Tag, title: "Fresh Deals", desc: "Find great prices on selected products" },
  { icon: Smile, title: "Happy Shopping", desc: "A simple and secure shopping experience" },
];

const PopularProducts = async () => {
  await connection();

  let products: Product[] = [];
  let loadError = false;

  try {
    const response = await axiosInstance.get<ApiResponse<Product[]>>(
      "/products?sort=rating&limit=8",
    );
    if (response.data.success && Array.isArray(response.data.data)) {
      products = response.data.data;
    } else {
      loadError = true;
      console.error("Product API returned an unsuccessful homepage response.");
    }
  } catch (error) {
    loadError = true;
    console.error("Failed to load homepage popular products:", error);
  }

  return (
    <section className="bg-base-100 py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <aside className="space-y-6 lg:col-span-3">
            <div className="rounded-xl border border-base-300 bg-base-200/50 p-6">
              <h2 className="mb-2 text-base font-bold text-base-content">
                A better way to shop
              </h2>
              <p className="mb-4 text-xs leading-relaxed text-base-content/70">
                Discover quality products, helpful support, and new offers for
                everyday shopping.
              </p>
              <Link href="/products" className="btn btn-warning btn-sm font-bold">
                Explore products
              </Link>
            </div>

            <div className="divide-y divide-base-300 rounded-xl border border-base-300 bg-base-100">
              {services.map(({ icon: Icon, title, desc }) => (
                <div key={title} className="flex items-center gap-4 p-4">
                  <Icon className="h-7 w-7 shrink-0 text-primary" aria-hidden="true" />
                  <div>
                    <h3 className="text-sm font-bold text-base-content">{title}</h3>
                    <p className="text-xs text-base-content/60">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </aside>

          <div className="space-y-5 lg:col-span-9">
            <div className="flex flex-wrap items-end justify-between gap-3 border-b border-base-300 pb-3">
              <div>
                <h2 className="text-xl font-bold text-base-content">
                  Popular Products
                </h2>
                <p className="mt-1 text-sm text-base-content/60">
                  Customer favorites from our latest collection
                </p>
              </div>
              <Link href="/products?sort=rating" className="link link-primary text-sm">
                View all products
              </Link>
            </div>

            {loadError ? (
              <p role="alert" className="rounded-xl bg-base-200 p-6 text-center text-sm text-error">
                Popular products could not be loaded. Please try again shortly.
              </p>
            ) : products.length > 0 ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            ) : (
              <div className="rounded-xl bg-base-200 p-8 text-center">
                <p className="font-semibold">New products are on their way.</p>
                <p className="mt-1 text-sm text-base-content/60">
                  Check back soon or browse the full collection.
                </p>
                <Link href="/products" className="btn btn-primary btn-sm mt-4">
                  Browse products
                </Link>
              </div>
            )}

            <Link
              href="/hot-deals"
              className="flex flex-col items-start justify-between gap-3 rounded-xl bg-secondary p-6 text-secondary-content transition-opacity hover:opacity-90 sm:flex-row sm:items-center"
            >
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-secondary-content/70">
                  ClickMart offers
                </p>
                <h3 className="mt-1 text-lg font-bold">
                  Find your next great deal
                </h3>
              </div>
              <span className="btn btn-primary btn-sm">Shop hot deals</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default PopularProducts;
