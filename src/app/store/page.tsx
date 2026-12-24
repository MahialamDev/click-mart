import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Package, Search, Store as StoreIcon } from "lucide-react";
import prisma from "@/lib/prisma";

export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | string[] | undefined>;

const firstValue = (value: string | string[] | undefined): string =>
  Array.isArray(value) ? value[0] ?? "" : value ?? "";

function getStoreInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();
}

export default async function StoreDirectoryPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const search = firstValue((await searchParams).search).trim();
  const stores = await prisma.store.findMany({
    where: {
      status: "APPROVED",
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" } },
              { description: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    select: {
      id: true,
      name: true,
      slug: true,
      logo: true,
      banner: true,
      description: true,
      _count: { select: { products: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const productCount = stores.reduce(
    (total, store) => total + store._count.products,
    0,
  );

  return (
    <main className="min-h-screen bg-base-200 py-8 text-base-content sm:py-12">
      <div className="mx-auto max-w-7xl space-y-8 px-4 sm:px-6 lg:px-8">
        <section className="relative overflow-hidden rounded-3xl bg-secondary px-6 py-10 text-secondary-content shadow-lg sm:px-10 sm:py-14">
          <div
            aria-hidden="true"
            className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-primary/20 blur-3xl"
          />
          <div className="relative z-10 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl space-y-4">
              <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-primary">
                <StoreIcon className="h-4 w-4" aria-hidden="true" />
                ClickMart marketplace
              </p>
              <h1 className="text-3xl font-black sm:text-5xl">
                Discover our stores
              </h1>
              <p className="max-w-xl text-sm leading-6 text-secondary-content/75 sm:text-base">
                Explore approved sellers and browse products from their shops.
                Store details and product counts update from the marketplace.
              </p>
            </div>
            <div className="flex gap-3">
              <div className="rounded-2xl border border-secondary-content/15 bg-secondary-content/10 px-4 py-3">
                <p className="text-2xl font-black">{stores.length}</p>
                <p className="text-xs text-secondary-content/70">
                  {search ? "Matching stores" : "Approved stores"}
                </p>
              </div>
              <div className="rounded-2xl border border-secondary-content/15 bg-secondary-content/10 px-4 py-3">
                <p className="text-2xl font-black">{productCount}</p>
                <p className="text-xs text-secondary-content/70">
                  Listed products
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-base-300 bg-base-100 p-4 shadow-sm sm:p-5">
          <form
            action="/store"
            method="get"
            className="flex flex-col gap-3 sm:flex-row"
          >
            <label className="sr-only" htmlFor="store-search">
              Search stores
            </label>
            <input
              id="store-search"
              type="search"
              name="search"
              defaultValue={search}
              placeholder="Search stores by name or description..."
              className="input input-bordered w-full border-base-300 bg-base-100 text-base-content"
            />
            <button type="submit" className="btn btn-primary">
              <Search className="h-4 w-4" aria-hidden="true" />
              Search stores
            </button>
            {search && (
              <Link href="/store" className="btn btn-ghost">
                Clear
              </Link>
            )}
          </form>
        </section>

        {stores.length > 0 ? (
          <section
            aria-label="Approved stores"
            className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
          >
            {stores.map((store) => (
              <article
                key={store.id}
                className="overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg motion-reduce:transform-none"
              >
                <div className="relative h-32 overflow-hidden bg-gradient-to-br from-primary/20 via-base-200 to-secondary/20">
                  {store.banner && (
                    <Image
                      src={store.banner}
                      alt=""
                      fill
                      unoptimized
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-base-content/30 to-transparent" />
                </div>

                <div className="p-5">
                  <div className="-mt-12 flex items-end justify-between gap-3">
                    <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-4 border-base-100 bg-primary text-2xl font-black text-primary-content shadow">
                      {store.logo ? (
                        <Image
                          src={store.logo}
                          alt={`${store.name} logo`}
                          fill
                          unoptimized
                          sizes="80px"
                          className="object-cover"
                        />
                      ) : (
                        getStoreInitials(store.name)
                      )}
                    </div>
                    <span className="mb-1 inline-flex items-center gap-1 rounded-full bg-success/10 px-3 py-1 text-xs font-bold text-success">
                      <BadgeCheck className="h-4 w-4" aria-hidden="true" />
                      Verified
                    </span>
                  </div>

                  <h2 className="mt-4 truncate text-xl font-black">
                    {store.name}
                  </h2>
                  <p className="mt-2 min-h-10 text-sm leading-5 text-base-content/65">
                    {store.description || "Browse this seller's product collection."}
                  </p>
                  <div className="mt-4 flex items-center justify-between border-t border-base-300 pt-4">
                    <span className="inline-flex items-center gap-2 text-sm text-base-content/70">
                      <Package className="h-4 w-4" aria-hidden="true" />
                      {store._count.products}{" "}
                      {store._count.products === 1 ? "product" : "products"}
                    </span>
                    <Link
                      href={`/store/${store.slug}`}
                      className="btn btn-primary btn-sm"
                    >
                      Visit store
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </section>
        ) : (
          <section className="rounded-2xl border border-dashed border-base-300 bg-base-100 px-6 py-14 text-center">
            <StoreIcon
              className="mx-auto h-11 w-11 text-base-content/40"
              aria-hidden="true"
            />
            <h2 className="mt-4 text-xl font-bold">
              {search ? "No stores match your search" : "Stores are coming soon"}
            </h2>
            <p className="mx-auto mt-2 max-w-lg text-sm text-base-content/60">
              {search
                ? "Try a different store name or clear the search to see all approved stores."
                : "There are no approved seller stores yet. Browse products or learn how to become a seller."}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              {search ? (
                <Link href="/store" className="btn btn-outline">
                  Show all stores
                </Link>
              ) : (
                <>
                  <Link href="/products" className="btn btn-primary">
                    Browse products
                  </Link>
                  <Link href="/become-a-seller" className="btn btn-outline">
                    Become a seller
                  </Link>
                </>
              )}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
