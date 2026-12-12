import Image from "next/image";
import Link from "next/link";
import { BadgeCheck, Search } from "lucide-react";
import { notFound } from "next/navigation";
import type { ApiResponse } from "@/lib/api-response";
import prisma from "@/lib/prisma";
import axiosInstance from "@/Hooks/axiosInstance";
import ProductCard from "@/components/products/cards/ProductCard";
import type { Product } from "@/types/product";

export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | string[] | undefined>;
type SortOption = "newest" | "price_asc" | "price_desc" | "rating";

interface Pagination {
  currentPage: number;
  totalPages: number;
  totalProducts: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

const firstValue = (value: string | string[] | undefined): string =>
  Array.isArray(value) ? value[0] ?? "" : value ?? "";

const isSortOption = (value: string): value is SortOption =>
  value === "newest" ||
  value === "price_asc" ||
  value === "price_desc" ||
  value === "rating";

const parsePagination = (meta: unknown): Pagination | undefined => {
  if (
    typeof meta !== "object" ||
    meta === null ||
    !("pagination" in meta) ||
    typeof meta.pagination !== "object" ||
    meta.pagination === null
  ) {
    return undefined;
  }

  const pagination = meta.pagination;
  if (
    !("currentPage" in pagination) ||
    !("totalPages" in pagination) ||
    !("totalProducts" in pagination) ||
    !("hasNextPage" in pagination) ||
    !("hasPreviousPage" in pagination) ||
    typeof pagination.currentPage !== "number" ||
    typeof pagination.totalPages !== "number" ||
    typeof pagination.totalProducts !== "number" ||
    typeof pagination.hasNextPage !== "boolean" ||
    typeof pagination.hasPreviousPage !== "boolean"
  ) {
    return undefined;
  }

  return {
    currentPage: pagination.currentPage,
    totalPages: pagination.totalPages,
    totalProducts: pagination.totalProducts,
    hasNextPage: pagination.hasNextPage,
    hasPreviousPage: pagination.hasPreviousPage,
  };
};

const getPageItems = (
  currentPage: number,
  totalPages: number,
): (number | "ellipsis")[] => {
  const pages = new Set<number>([1, totalPages]);
  for (
    let page = Math.max(1, currentPage - 1);
    page <= Math.min(totalPages, currentPage + 1);
    page += 1
  ) {
    pages.add(page);
  }

  const orderedPages = [...pages].sort((first, second) => first - second);
  return orderedPages.reduce<(number | "ellipsis")[]>(
    (items, page, index) => {
      if (index > 0 && page - orderedPages[index - 1] > 1) {
        items.push("ellipsis");
      }
      items.push(page);
      return items;
    },
    [],
  );
};

export default async function StorefrontPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const [{ slug }, currentSearchParams] = await Promise.all([
    params,
    searchParams,
  ]);
  const store = await prisma.store.findUnique({
    where: { slug },
    select: {
      id: true,
      name: true,
      slug: true,
      logo: true,
      banner: true,
      description: true,
      status: true,
      _count: { select: { products: true } },
    },
  });

  if (!store || store.status !== "APPROVED") {
    notFound();
  }

  const search = firstValue(currentSearchParams.search).trim();
  const selectedCategory = firstValue(currentSearchParams.category);
  const sortValue = firstValue(currentSearchParams.sort);
  const sort = isSortOption(sortValue) ? sortValue : "newest";
  const requestedPage = Number(firstValue(currentSearchParams.page));
  const page =
    Number.isSafeInteger(requestedPage) && requestedPage > 0
      ? requestedPage
      : 1;
  const limit = 12;

  const [categories, productsResponse] = await Promise.all([
    prisma.category.findMany({
      where: {
        isActive: true,
        products: { some: { storeId: store.id } },
      },
      select: { id: true, name: true, slug: true },
      orderBy: { name: "asc" },
    }),
    (() => {
      const query = new URLSearchParams({
        store: store.slug,
        page: String(page),
        limit: String(limit),
        sort,
      });
      if (search) query.set("search", search);
      if (selectedCategory) query.set("category", selectedCategory);
      return axiosInstance.get<ApiResponse<Product[]>>(
        `/products?${query.toString()}`,
      );
    })(),
  ]);

  if (
    !productsResponse.data.success ||
    !Array.isArray(productsResponse.data.data)
  ) {
    throw new Error(
      productsResponse.data.message || "Store products could not be loaded.",
    );
  }

  const products = productsResponse.data.data;
  const pagination = parsePagination(productsResponse.data.meta);
  const pageHref = (nextPage: number) => {
    const query = new URLSearchParams();
    if (search) query.set("search", search);
    if (selectedCategory) query.set("category", selectedCategory);
    if (sort !== "newest") query.set("sort", sort);
    query.set("page", String(nextPage));
    return `/store/${store.slug}?${query.toString()}`;
  };

  return (
    <main className="min-h-screen bg-base-200 py-8 text-base-content">
      <div className="mx-auto max-w-7xl space-y-8 px-4 sm:px-6 lg:px-8">
        <section className="overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-sm">
          <div className="relative h-40 bg-gradient-to-r from-secondary to-primary sm:h-56">
            {store.banner && (
              <Image
                src={store.banner}
                alt={`${store.name} store banner`}
                fill
                priority
                sizes="100vw"
                className="object-cover"
              />
            )}
            <div className="absolute inset-0 bg-base-content/10" />
          </div>

          <div className="relative flex flex-col gap-5 p-5 sm:flex-row sm:items-end sm:p-8">
            <div className="relative -mt-16 flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-4 border-base-100 bg-base-200 text-3xl font-black text-base-content shadow-md sm:-mt-20 sm:h-28 sm:w-28">
              {store.logo ? (
                <Image
                  src={store.logo}
                  alt={`${store.name} logo`}
                  fill
                  sizes="112px"
                  className="object-cover"
                />
              ) : (
                store.name.charAt(0).toUpperCase()
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-black sm:text-3xl">{store.name}</h1>
                <span className="badge badge-primary gap-1">
                  <BadgeCheck className="h-4 w-4" aria-hidden="true" />
                  Verified Seller
                </span>
              </div>
              {store.description && (
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-base-content/70">
                  {store.description}
                </p>
              )}
            </div>

            <div className="rounded-xl bg-base-200 px-4 py-3 text-center">
              <p className="text-xl font-black">{store._count.products}</p>
              <p className="text-xs text-base-content/60">Products</p>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-base-300 bg-base-100 p-4 shadow-sm sm:p-5">
          <form
            action={`/store/${store.slug}`}
            method="get"
            className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_auto]"
          >
            <label className="form-control">
              <span className="label-text mb-1 text-xs font-semibold">
                Search this store
              </span>
              <input
                type="search"
                name="search"
                defaultValue={search}
                placeholder="Search products..."
                className="input input-bordered w-full border-base-300 bg-base-100 text-base-content"
              />
            </label>

            <label className="form-control">
              <span className="label-text mb-1 text-xs font-semibold">
                Category
              </span>
              <select
                name="category"
                defaultValue={selectedCategory}
                className="select select-bordered w-full border-base-300 bg-base-100 text-base-content"
              >
                <option value="">All categories</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.slug}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="form-control">
              <span className="label-text mb-1 text-xs font-semibold">
                Sort By
              </span>
              <select
                name="sort"
                defaultValue={sort}
                className="select select-bordered w-full border-base-300 bg-base-100 text-base-content"
              >
                <option value="newest">Newest</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="rating">Top Rated</option>
              </select>
            </label>

            <div className="flex items-end gap-2">
              <button type="submit" className="btn btn-primary flex-1">
                <Search className="h-4 w-4" aria-hidden="true" />
                Apply
              </button>
              <Link
                href={`/store/${store.slug}`}
                className="btn btn-ghost"
                aria-label="Clear store filters"
              >
                Clear
              </Link>
            </div>
          </form>
        </section>

        <section className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-xl font-bold">Store Products</h2>
              <p className="mt-1 text-sm text-base-content/60">
                {pagination?.totalProducts ?? products.length} products found
              </p>
            </div>
          </div>

          {products.length > 0 ? (
            <div className="grid grid-cols-2 gap-2 md:gap-6 lg:grid-cols-4">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-base-300 bg-base-100 px-6 py-16 text-center">
              <h3 className="text-lg font-bold">No products found</h3>
              <p className="mt-2 text-sm text-base-content/60">
                Try another search or category.
              </p>
            </div>
          )}

          {pagination && pagination.totalPages > 1 && (
            <nav
              aria-label="Store product pages"
              className="flex flex-col items-center gap-3 pt-2"
            >
              <div className="w-full overflow-x-auto">
                <div className="mx-auto flex w-max min-w-full items-center justify-center gap-1.5 px-1">
                  {pagination.hasPreviousPage ? (
                    <Link
                      href={pageHref(pagination.currentPage - 1)}
                      className="btn btn-sm btn-outline border-base-300"
                      aria-label="Previous store products page"
                    >
                      Previous
                    </Link>
                  ) : (
                    <span className="btn btn-sm btn-disabled">Previous</span>
                  )}
                  {getPageItems(
                    pagination.currentPage,
                    pagination.totalPages,
                  ).map((item, index) =>
                    item === "ellipsis" ? (
                      <span
                        key={`ellipsis-${index}`}
                        className="px-1 text-base-content/60"
                        aria-hidden="true"
                      >
                        …
                      </span>
                    ) : item === pagination.currentPage ? (
                      <span
                        key={item}
                        className="btn btn-sm btn-primary"
                        aria-current="page"
                      >
                        {item}
                      </span>
                    ) : (
                      <Link
                        key={item}
                        href={pageHref(item)}
                        className="btn btn-sm btn-outline border-base-300"
                        aria-label={`Go to store products page ${item}`}
                      >
                        {item}
                      </Link>
                    ),
                  )}
                  {pagination.hasNextPage ? (
                    <Link
                      href={pageHref(pagination.currentPage + 1)}
                      className="btn btn-sm btn-outline border-base-300"
                      aria-label="Next store products page"
                    >
                      Next
                    </Link>
                  ) : (
                    <span className="btn btn-sm btn-disabled">Next</span>
                  )}
                </div>
              </div>
              <p className="text-sm text-base-content/70">
                Page {pagination.currentPage} of {pagination.totalPages}
              </p>
            </nav>
          )}
        </section>
      </div>
    </main>
  );
}
