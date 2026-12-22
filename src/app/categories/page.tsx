import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Camera,
  Gamepad2,
  Headphones,
  Laptop,
  Monitor,
  Printer,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Truck,
  Watch,
} from "lucide-react";
import prisma from "@/lib/prisma";

export const dynamic = "force-dynamic";

function getCategoryIcon(name: string) {
  const normalizedName = name.toLowerCase();

  if (/(phone|mobile)/.test(normalizedName)) return Smartphone;
  if (/(headphone|earbud|audio|speaker)/.test(normalizedName)) return Headphones;
  if (/(laptop|computer|pc)/.test(normalizedName)) return Laptop;
  if (/(camera|photo)/.test(normalizedName)) return Camera;
  if (/(game|gaming|console)/.test(normalizedName)) return Gamepad2;
  if (/(watch|wearable)/.test(normalizedName)) return Watch;
  if (/(printer)/.test(normalizedName)) return Printer;
  if (/(monitor|display|television|tv)/.test(normalizedName)) return Monitor;

  return ShoppingBag;
}

export default async function CategoriesPage() {
  const categories = await prisma.category.findMany({
    where: { isActive: true },
    select: {
      id: true,
      name: true,
      slug: true,
      image: true,
      _count: {
        select: {
          products: {
            where: {
              OR: [
                { storeId: null },
                { store: { is: { status: "APPROVED" } } },
              ],
            },
          },
        },
      },
    },
    orderBy: { name: "asc" },
  });

  const totalProducts = categories.reduce(
    (total, category) => total + category._count.products,
    0,
  );

  return (
    <div className="min-h-screen bg-base-100 py-8 sm:py-12">
      <div className="mx-auto max-w-7xl space-y-10 px-4 sm:px-6 lg:px-8">
        <section className="relative overflow-hidden rounded-3xl bg-secondary px-6 py-10 text-secondary-content shadow-lg sm:px-10 sm:py-14">
          <div
            aria-hidden="true"
            className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-primary/20 blur-3xl"
          />
          <div className="relative z-10 max-w-2xl space-y-4">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
              Find what you need
            </p>
            <h1 className="text-3xl font-black sm:text-5xl">
              Shop by category
            </h1>
            <p className="max-w-xl text-sm leading-6 text-secondary-content/75 sm:text-base">
              Browse our collections, discover new favorites, and find the
              products that fit your everyday life.
            </p>
            <Link
              href="/products"
              className="btn btn-primary mt-2 rounded-xl border-none text-primary-content"
            >
              Explore all products
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="relative z-10 mt-8 flex gap-3 sm:absolute sm:bottom-10 sm:right-10 sm:mt-0">
            <div className="rounded-2xl border border-secondary-content/15 bg-secondary-content/10 px-4 py-3 backdrop-blur">
              <p className="text-2xl font-black">{categories.length}</p>
              <p className="text-xs text-secondary-content/70">Categories</p>
            </div>
            <div className="rounded-2xl border border-secondary-content/15 bg-secondary-content/10 px-4 py-3 backdrop-blur">
              <p className="text-2xl font-black">{totalProducts}</p>
              <p className="text-xs text-secondary-content/70">
                Available products
              </p>
            </div>
          </div>
        </section>

        <section aria-labelledby="category-list-heading" className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2
                id="category-list-heading"
                className="text-2xl font-black text-base-content"
              >
                Browse our collections
              </h2>
              <p className="mt-1 text-sm text-base-content/60">
                Choose a category to see its available products.
              </p>
            </div>
            <span className="text-sm font-medium text-base-content/60">
              {categories.length} collections
            </span>
          </div>

          {categories.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {categories.map((category) => {
                const Icon = getCategoryIcon(category.name);

                return (
                  <Link
                    key={category.id}
                    href={`/products?category=${encodeURIComponent(category.slug)}`}
                    className="group flex min-h-32 items-center gap-4 rounded-2xl border border-base-300 bg-base-100 p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md motion-reduce:transform-none motion-reduce:transition-none"
                  >
                    <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-primary/15 via-primary/5 to-base-200 text-primary">
                      {category.image ? (
                        <Image
                          src={category.image}
                          alt=""
                          fill
                          sizes="80px"
                          className="object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transform-none"
                        />
                      ) : (
                        <Icon className="h-9 w-9" aria-hidden="true" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-base font-bold text-base-content">
                        {category.name}
                      </h3>
                      <p className="mt-1 text-sm text-base-content/60">
                        {category._count.products}{" "}
                        {category._count.products === 1 ? "product" : "products"}
                      </p>
                      <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-primary">
                        Browse category
                        <ArrowRight
                          className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 motion-reduce:transform-none"
                          aria-hidden="true"
                        />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="rounded-2xl border border-base-300 bg-base-200/50 px-6 py-12 text-center">
              <ShoppingBag
                className="mx-auto h-10 w-10 text-base-content/40"
                aria-hidden="true"
              />
              <h3 className="mt-3 font-bold text-base-content">
                Categories are coming soon
              </h3>
              <p className="mt-1 text-sm text-base-content/60">
                Explore all products while we prepare our collections.
              </p>
              <Link href="/products" className="btn btn-primary btn-sm mt-4">
                View products
              </Link>
            </div>
          )}
        </section>

        <section
          aria-label="Shopping tips"
          className="grid gap-4 rounded-2xl border border-base-300 bg-base-200/50 p-5 sm:grid-cols-3 sm:p-6"
        >
          <div className="flex items-start gap-3">
            <span className="rounded-xl bg-primary/10 p-2 text-primary">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h3 className="font-bold text-base-content">Discover more</h3>
              <p className="mt-1 text-sm text-base-content/60">
                Explore collections to find products you might have missed.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <span className="rounded-xl bg-primary/10 p-2 text-primary">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h3 className="font-bold text-base-content">Compare your picks</h3>
              <p className="mt-1 text-sm text-base-content/60">
                Review product details and choose what works for you.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <span className="rounded-xl bg-primary/10 p-2 text-primary">
              <Truck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h3 className="font-bold text-base-content">Ready when you are</h3>
              <p className="mt-1 text-sm text-base-content/60">
                Add your favorites to cart whenever you find the right fit.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
