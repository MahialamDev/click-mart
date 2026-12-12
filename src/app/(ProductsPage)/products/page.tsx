import Link from "next/link";
import axiosInstance from "@/Hooks/axiosInstance";
import type { ApiResponse } from "@/lib/api-response";
import type { Category, Product } from "@/types/product";
import ProductCard from "@/components/products/cards/ProductCard";
import ProductFilters from "./ProductFilters";

export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | string[] | undefined>;
type SortOption = "newest" | "price_asc" | "price_desc" | "rating";

interface Pagination {
  currentPage: number;
  limit: number;
  totalProducts: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

const firstValue = (value: string | string[] | undefined): string =>
  Array.isArray(value) ? value[0] ?? "" : value ?? "";

const categoryValues = (
  category: string | string[] | undefined,
  categoryId: string | string[] | undefined,
): string[] =>
  [...(Array.isArray(category) ? category : category ? [category] : []),
  ...(Array.isArray(categoryId) ? categoryId : categoryId ? [categoryId] : [])]
    .flatMap((value) => value.split(","))
    .map((value) => value.trim())
    .filter(Boolean);

const toApiParams = (searchParams: SearchParams): URLSearchParams => {
  const params = new URLSearchParams();
  for (const key of [
    "search",
    "minPrice",
    "maxPrice",
    "inStock",
    "minRating",
    "sort",
    "page",
    "limit",
  ]) {
    const value = firstValue(searchParams[key]);
    if (value) params.set(key, value);
  }
  categoryValues(searchParams.category, searchParams.categoryId).forEach(
    (category) => params.append("category", category),
  );
  return params;
};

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
    !("limit" in pagination) ||
    !("totalProducts" in pagination) ||
    !("totalPages" in pagination) ||
    !("hasNextPage" in pagination) ||
    !("hasPreviousPage" in pagination) ||
    typeof pagination.currentPage !== "number" ||
    typeof pagination.limit !== "number" ||
    typeof pagination.totalProducts !== "number" ||
    typeof pagination.totalPages !== "number" ||
    typeof pagination.hasNextPage !== "boolean" ||
    typeof pagination.hasPreviousPage !== "boolean"
  ) {
    return undefined;
  }

  return {
    currentPage: pagination.currentPage,
    limit: pagination.limit,
    totalProducts: pagination.totalProducts,
    totalPages: pagination.totalPages,
    hasNextPage: pagination.hasNextPage,
    hasPreviousPage: pagination.hasPreviousPage,
  };
};

const isSortOption = (value: string): value is SortOption =>
  value === "newest" ||
  value === "price_asc" ||
  value === "price_desc" ||
  value === "rating";

const getPaginationItems = (
  currentPage: number,
  totalPages: number,
): (number | "ellipsis")[] => {
  const pages = new Set<number>([1, totalPages]);
  const firstVisiblePage = Math.max(1, currentPage - 1);
  const lastVisiblePage = Math.min(totalPages, currentPage + 1);

  for (let page = firstVisiblePage; page <= lastVisiblePage; page += 1) {
    pages.add(page);
  }

  const orderedPages = [...pages].sort((first, second) => first - second);
  return orderedPages.reduce<(number | "ellipsis")[]>(
    (items, page, index) => {
      if (
        index > 0 &&
        page - orderedPages[index - 1] > 1
      ) {
        items.push("ellipsis");
      }
      items.push(page);
      return items;
    },
    [],
  );
};

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const currentSearchParams = await searchParams;
  const apiParams = toApiParams(currentSearchParams);
  const apiQuery = apiParams.toString();
  const productsRequest = axiosInstance.get<ApiResponse<Product[]>>(
    `/products${apiQuery ? `?${apiQuery}` : ""}`,
  );
  const categoriesRequest =
    axiosInstance.get<ApiResponse<Category[]>>("/products/categories");
  const [productsResult, categoriesResult] = await Promise.allSettled([
    productsRequest,
    categoriesRequest,
  ]);

  let products: Product[] = [];
  let pagination: Pagination | undefined;
  let loadError = false;
  let categories: Category[] = [];
  let categoriesLoadError = false;

  if (productsResult.status === "fulfilled") {
    const response = productsResult.value.data;
    if (response.success && Array.isArray(response.data)) {
      products = response.data;
      pagination = parsePagination(response.meta);
    } else {
      loadError = true;
      console.error("Product API returned an unsuccessful response.");
    }
  } else {
    loadError = true;
    console.error("Failed to fetch products:", productsResult.reason);
  }

  if (categoriesResult.status === "fulfilled") {
    const response = categoriesResult.value.data;
    if (response.success && Array.isArray(response.data)) {
      categories = response.data;
    } else {
      categoriesLoadError = true;
      console.error("Category API returned an unsuccessful response.");
    }
  } else {
    categoriesLoadError = true;
    console.error("Failed to fetch product categories:", categoriesResult.reason);
  }

  const currentPage = pagination?.currentPage ?? 1;
  const pageHref = (page: number) => {
    const params = new URLSearchParams(apiParams.toString());
    params.set("page", String(page));
    return `/products?${params.toString()}`;
  };
  const initialSortValue = firstValue(currentSearchParams.sort);
  const initialSort = isSortOption(initialSortValue)
    ? initialSortValue
    : "newest";
  const initialCategories = categoryValues(
    currentSearchParams.category,
    currentSearchParams.categoryId,
  );

  return (
    <div className="bg-base-100 min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-2 sm:px-6 lg:px-8 space-y-8">
        <div className="flex items-center justify-between border-b border-base-200 pb-4">
          <div>
            <h1 className="text-3xl font-black text-base-content">
              All Products
            </h1>
            <p className="text-sm text-base-content/60">
              Explore our complete collection of gadgets
            </p>
          </div>

          <ProductFilters
            key={apiQuery}
            categories={categories}
            categoriesLoadError={categoriesLoadError}
            initialSearch={firstValue(currentSearchParams.search)}
            initialCategories={initialCategories}
            initialMinPrice={firstValue(currentSearchParams.minPrice)}
            initialMaxPrice={firstValue(currentSearchParams.maxPrice)}
            initialInStock={
              firstValue(currentSearchParams.inStock).toLowerCase() === "true"
            }
            initialMinRating={firstValue(currentSearchParams.minRating)}
            initialSort={initialSort}
            initialLimit={firstValue(currentSearchParams.limit)}
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-2 md:gap-6">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>

        {pagination && pagination.totalProducts > 0 && (
          <nav
            aria-label="Product pages"
            className="flex flex-col items-center justify-center gap-3"
          >
            <div className="w-full overflow-x-auto">
              <div className="mx-auto flex w-max min-w-full items-center justify-center gap-1.5 px-1">
                {pagination.hasPreviousPage ? (
                  <Link
                    href={pageHref(currentPage - 1)}
                    className="btn btn-sm btn-outline border-base-300"
                    aria-label="Previous page"
                  >
                    Previous
                  </Link>
                ) : (
                  <span className="btn btn-sm btn-disabled">Previous</span>
                )}
                {getPaginationItems(currentPage, pagination.totalPages).map(
                  (item, index) =>
                    item === "ellipsis" ? (
                      <span
                        key={`ellipsis-${index}`}
                        className="px-1 text-base-content/60"
                        aria-hidden="true"
                      >
                        …
                      </span>
                    ) : item === currentPage ? (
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
                        aria-label={`Go to page ${item}`}
                      >
                        {item}
                      </Link>
                    ),
                )}
                {pagination.hasNextPage ? (
                  <Link
                    href={pageHref(currentPage + 1)}
                    className="btn btn-sm btn-outline border-base-300"
                    aria-label="Next page"
                  >
                    Next
                  </Link>
                ) : (
                  <span className="btn btn-sm btn-disabled">Next</span>
                )}
              </div>
            </div>
            <span className="text-sm text-base-content/70">
              Page {pagination.currentPage} of {pagination.totalPages}
            </span>
          </nav>
        )}

        {loadError ? (
          <div role="alert" className="text-center py-20">
            <h2 className="text-xl font-bold">Products could not be loaded</h2>
            <p className="text-base-content/60 mt-2">
              Please try again in a moment.
            </p>
          </div>
        ) : products.length === 0 ? (
          <div className="text-center py-20">
            <h2 className="text-xl font-bold">No Products Found</h2>
            <p className="text-base-content/60 mt-2">
              Products will appear here once they are added.
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
