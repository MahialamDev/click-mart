"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Filter, X } from "lucide-react";
import type { Category } from "@/types/product";

type SortOption = "newest" | "price_asc" | "price_desc" | "rating";

interface ProductFiltersProps {
  categories: Pick<Category, "id" | "name" | "slug">[];
  categoriesLoadError: boolean;
  initialSearch: string;
  initialCategories: string[];
  initialMinPrice: string;
  initialMaxPrice: string;
  initialInStock: boolean;
  initialMinRating: string;
  initialSort: SortOption;
  initialLimit: string;
}

interface FilterDraft {
  categories: string[];
  minPrice: string;
  maxPrice: string;
  inStock: boolean;
  minRating: string;
  sort: SortOption;
}

const ProductFilters = ({
  categories,
  categoriesLoadError,
  initialSearch,
  initialCategories,
  initialMinPrice,
  initialMaxPrice,
  initialInStock,
  initialMinRating,
  initialSort,
  initialLimit,
}: ProductFiltersProps) => {
  const router = useRouter();
  const pathname = usePathname();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedCategories, setSelectedCategories] = useState<string[]>(
    initialCategories.map(
      (value) =>
        categories.find(
          (category) => category.id === value || category.slug === value,
        )?.id ?? value,
    ),
  );
  const [minPrice, setMinPrice] = useState(initialMinPrice);
  const [maxPrice, setMaxPrice] = useState(initialMaxPrice);
  const [inStock, setInStock] = useState(initialInStock);
  const [minRating, setMinRating] = useState(initialMinRating);
  const [sort, setSort] = useState<SortOption>(initialSort);
  const [validationMessage, setValidationMessage] = useState("");

  useEffect(() => {
    if (!isOpen) return;

    const trigger = triggerRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("keydown", closeOnEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", closeOnEscape);
      trigger?.focus();
    };
  }, [isOpen]);

  const activeFilterCount = useMemo(
    () =>
      Number(selectedCategories.length > 0) +
      Number(minPrice.trim().length > 0) +
      Number(maxPrice.trim().length > 0) +
      Number(inStock) +
      Number(minRating.trim().length > 0) +
      Number(sort !== "newest"),
    [inStock, maxPrice, minPrice, minRating, selectedCategories.length, sort],
  );

  const navigateWithFilters = (filters: FilterDraft) => {
    const params = new URLSearchParams();
    const search = initialSearch.trim();
    if (search) params.set("search", search);
    filters.categories.forEach((category) =>
      params.append("category", category),
    );
    if (filters.minPrice.trim()) {
      params.set("minPrice", filters.minPrice.trim());
    }
    if (filters.maxPrice.trim()) {
      params.set("maxPrice", filters.maxPrice.trim());
    }
    if (filters.inStock) params.set("inStock", "true");
    if (filters.minRating.trim()) {
      params.set("minRating", filters.minRating.trim());
    }
    if (filters.sort !== "newest") params.set("sort", filters.sort);
    if (initialLimit.trim()) params.set("limit", initialLimit.trim());

    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname);
  };

  const handleApply = () => {
    const minimum = minPrice.trim() ? Number(minPrice) : undefined;
    const maximum = maxPrice.trim() ? Number(maxPrice) : undefined;
    if (
      (minimum !== undefined && (!Number.isFinite(minimum) || minimum < 0)) ||
      (maximum !== undefined && (!Number.isFinite(maximum) || maximum < 0))
    ) {
      setValidationMessage("Enter valid non-negative prices.");
      return;
    }
    if (
      minimum !== undefined &&
      maximum !== undefined &&
      minimum > maximum
    ) {
      setValidationMessage("Minimum price cannot exceed maximum price.");
      return;
    }

    setValidationMessage("");
    navigateWithFilters({
      categories: selectedCategories,
      minPrice,
      maxPrice,
      inStock,
      minRating,
      sort,
    });
    setIsOpen(false);
  };

  const handleClear = () => {
    const clearedFilters: FilterDraft = {
      categories: [],
      minPrice: "",
      maxPrice: "",
      inStock: false,
      minRating: "",
      sort: "newest",
    };
    setSelectedCategories([]);
    setMinPrice("");
    setMaxPrice("");
    setInStock(false);
    setMinRating("");
    setSort("newest");
    setValidationMessage("");
    navigateWithFilters(clearedFilters);
    setIsOpen(false);
  };

  const toggleCategory = (categoryId: string) => {
    setSelectedCategories((current) =>
      current.includes(categoryId)
        ? current.filter((value) => value !== categoryId)
        : [...current, categoryId],
    );
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className="btn btn-outline border-base-300 gap-2"
        aria-expanded={isOpen}
        aria-controls="product-filter-panel"
        onClick={() => setIsOpen(true)}
      >
        <Filter className="w-4 h-4" aria-hidden="true" />
        Filter
        {activeFilterCount > 0 && (
          <span className="badge badge-primary badge-sm">
            {activeFilterCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-[80]">
          <button
            type="button"
            className="absolute inset-0 h-full w-full cursor-default bg-black/50"
            aria-label="Close filters"
            onClick={() => setIsOpen(false)}
          />
          <aside
            id="product-filter-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="product-filter-title"
            className="absolute right-0 top-0 flex h-full w-full max-w-sm flex-col border-l border-base-300 bg-base-100 text-base-content shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-base-300 p-5">
              <div>
                <h2
                  id="product-filter-title"
                  className="text-xl font-bold"
                >
                  Filters
                </h2>
                {activeFilterCount > 0 && (
                  <p className="mt-1 text-sm text-base-content/60">
                    {activeFilterCount} active{" "}
                    {activeFilterCount === 1 ? "filter" : "filters"}
                  </p>
                )}
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                className="btn btn-ghost btn-circle btn-sm"
                aria-label="Close filters"
                onClick={() => setIsOpen(false)}
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto p-5">
              <fieldset>
                <legend className="mb-3 text-sm font-bold">Categories</legend>
                {categoriesLoadError ? (
                  <p className="text-sm text-error">
                    Categories could not be loaded.
                  </p>
                ) : categories.length > 0 ? (
                  <div className="max-h-52 space-y-1 overflow-y-auto">
                    {categories.map((category) => (
                      <label
                        key={category.id}
                        htmlFor={`filter-category-${category.id}`}
                        className="label cursor-pointer justify-start gap-3 rounded-lg px-2 py-1.5 hover:bg-base-200"
                      >
                        <input
                          id={`filter-category-${category.id}`}
                          type="checkbox"
                          className="checkbox checkbox-primary checkbox-sm"
                          checked={selectedCategories.includes(category.id)}
                          onChange={() => toggleCategory(category.id)}
                        />
                        <span className="label-text text-base-content">
                          {category.name}
                        </span>
                      </label>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-base-content/60">
                    No categories available.
                  </p>
                )}
              </fieldset>

              <fieldset>
                <legend className="mb-3 text-sm font-bold">Price range</legend>
                <div className="grid grid-cols-2 gap-3">
                  <label className="form-control">
                    <span className="label-text mb-1 text-xs text-base-content/70">
                      Minimum
                    </span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={minPrice}
                      onChange={(event) => setMinPrice(event.target.value)}
                      placeholder="৳0"
                      className="input input-bordered w-full border-base-300 bg-base-100 text-base-content"
                    />
                  </label>
                  <label className="form-control">
                    <span className="label-text mb-1 text-xs text-base-content/70">
                      Maximum
                    </span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={maxPrice}
                      onChange={(event) => setMaxPrice(event.target.value)}
                      placeholder="No limit"
                      className="input input-bordered w-full border-base-300 bg-base-100 text-base-content"
                    />
                  </label>
                </div>
              </fieldset>

              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-base-300 p-3">
                <span className="text-sm font-medium">In Stock Only</span>
                <input
                  type="checkbox"
                  className="toggle toggle-primary toggle-sm"
                  checked={inStock}
                  onChange={(event) => setInStock(event.target.checked)}
                />
              </label>

              <label className="form-control w-full">
                <span className="label-text mb-2 text-sm font-bold">
                  Minimum Rating
                </span>
                <select
                  value={minRating}
                  onChange={(event) => setMinRating(event.target.value)}
                  className="select select-bordered w-full border-base-300 bg-base-100 text-base-content"
                >
                  <option value="">Any rating</option>
                  <option value="3">3 stars and up</option>
                  <option value="4">4 stars and up</option>
                  <option value="4.5">4.5 stars and up</option>
                </select>
              </label>

              <label className="form-control w-full">
                <span className="label-text mb-2 text-sm font-bold">
                  Sort By
                </span>
                <select
                  value={sort}
                  onChange={(event) =>
                    setSort(event.target.value as SortOption)
                  }
                  className="select select-bordered w-full border-base-300 bg-base-100 text-base-content"
                >
                  <option value="newest">Newest</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="rating">Top Rated</option>
                </select>
              </label>

              {validationMessage && (
                <p className="text-sm text-error" role="alert">
                  {validationMessage}
                </p>
              )}
            </div>

            <div className="flex gap-3 border-t border-base-300 p-5">
              <button
                type="button"
                className="btn btn-ghost flex-1"
                onClick={handleClear}
              >
                Clear Filters
              </button>
              <button
                type="button"
                className="btn btn-primary flex-1"
                onClick={handleApply}
              >
                Apply Filters
              </button>
            </div>
          </aside>
        </div>
      )}
    </>
  );
};

export default ProductFilters;
