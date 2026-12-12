"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { Suspense, useEffect, useRef, useState, type FormEvent } from "react";
import axiosInstance from "@/Hooks/axiosInstance";
import { siteConfig } from "@/lib/config/site";

interface SearchResult {
  id: string;
  slug: string;
  title: string;
  price: number;
  category: { name: string };
  images: { url: string; alt: string | null }[];
}

interface SearchFormProps {
  variant?: "desktop" | "mobile";
}

interface SearchState {
  term: string;
  status: "loading" | "success" | "error";
  results: SearchResult[];
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const parseSearchResults = (value: unknown): SearchResult[] => {
  if (!Array.isArray(value)) {
    throw new Error("Search results were not returned in the expected format.");
  }

  return value.map((item) => {
    if (
      !isRecord(item) ||
      typeof item.id !== "string" ||
      typeof item.slug !== "string" ||
      typeof item.title !== "string" ||
      typeof item.price !== "number" ||
      !isRecord(item.category) ||
      typeof item.category.name !== "string" ||
      !Array.isArray(item.images)
    ) {
      throw new Error("A search result was not returned in the expected format.");
    }

    const images = item.images.map((image) => {
      if (
        !isRecord(image) ||
        typeof image.url !== "string" ||
        (image.alt !== null && typeof image.alt !== "string")
      ) {
        throw new Error("A product image was not returned in the expected format.");
      }
      return { url: image.url, alt: image.alt };
    });

    return {
      id: item.id,
      slug: item.slug,
      title: item.title,
      price: item.price,
      category: { name: item.category.name },
      images,
    };
  });
};

const SearchFormFallback = ({ variant = "desktop" }: SearchFormProps) => {
  const isDesktop = variant === "desktop";
  return (
    <div className="relative w-full">
      <form
        role="search"
        className={`flex w-full overflow-hidden border border-secondary-content/20 bg-secondary-content/10 transition-colors focus-within:border-primary ${
          isDesktop ? "rounded-xl" : "rounded-lg"
        }`}
      >
        <input
          type="search"
          placeholder={
            isDesktop
              ? "Search for gadgets, accessories and more..."
              : "Search products..."
          }
          aria-label="Search products"
          disabled
          className={`w-full bg-transparent text-secondary-content placeholder:text-secondary-content/60 focus:outline-none ${
            isDesktop ? "px-4 py-2.5 text-sm" : "px-3 py-2 text-sm"
          }`}
        />
        <button
          type="button"
          aria-label="Search"
          disabled
          className={`flex items-center justify-center gap-2 bg-primary font-bold text-primary-content ${
            isDesktop ? "px-6 py-2.5 text-xs uppercase tracking-wider" : "px-4 py-2"
          }`}
        >
          <Search className="h-4 w-4" aria-hidden="true" />
          {isDesktop && <span>Search</span>}
        </button>
      </form>
    </div>
  );
};

const SearchFormContent = ({
  variant = "desktop",
  initialQuery,
  currentSearchParams,
}: SearchFormProps & {
  initialQuery: string;
  currentSearchParams: string;
}) => {
  const router = useRouter();
  const pathname = usePathname();
  const rootRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState(initialQuery);
  const [searchState, setSearchState] = useState<SearchState | null>(null);
  const [isFocused, setIsFocused] = useState(false);
  const isDesktop = variant === "desktop";
  const trimmedQuery = query.trim();
  const showSuggestions = isFocused && trimmedQuery.length > 0;
  const resultsId = `navbar-product-search-results-${variant}`;
  const currentSearchState =
    searchState?.term === trimmedQuery ? searchState : null;
  const isLoading =
    showSuggestions &&
    (!currentSearchState || currentSearchState.status === "loading");
  const hasError = currentSearchState?.status === "error";
  const results =
    currentSearchState?.status === "success"
      ? currentSearchState.results
      : [];

  useEffect(() => {
    const term = query.trim();
    if (!term) return;

    let active = true;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => {
      setSearchState({ term, status: "loading", results: [] });
      void axiosInstance
        .get("/products", {
          params: { search: term, limit: 5 },
          signal: controller.signal,
        })
        .then((response) => {
          if (!active) return;
          setSearchState({
            term,
            status: "success",
            results: parseSearchResults(response.data?.data),
          });
        })
        .catch(() => {
          if (active && !controller.signal.aborted) {
            setSearchState({ term, status: "error", results: [] });
          }
        });
    }, 300);

    return () => {
      active = false;
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [query]);

  useEffect(() => {
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !rootRef.current?.contains(event.target)
      ) {
        setIsFocused(false);
      }
    };

    document.addEventListener("pointerdown", closeOnOutsideClick);
    return () =>
      document.removeEventListener("pointerdown", closeOnOutsideClick);
  }, []);

  const buildSearchUrl = (term: string) => {
    const params =
      pathname === siteConfig.search.path
        ? new URLSearchParams(currentSearchParams)
        : new URLSearchParams();
    params.set(siteConfig.search.param, term);
    params.delete("page");
    return `${siteConfig.search.path}?${params.toString()}`;
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!trimmedQuery) return;

    (document.activeElement as HTMLElement | null)?.blur();
    router.push(buildSearchUrl(trimmedQuery));
    setIsFocused(false);
  };

  return (
    <div ref={rootRef} className="relative w-full">
      <form
        role="search"
        onSubmit={handleSubmit}
        className={`flex w-full overflow-hidden border border-secondary-content/20 bg-secondary-content/10 transition-colors focus-within:border-primary ${
          isDesktop ? "rounded-xl" : "rounded-lg"
        }`}
      >
        <input
          type="search"
          name={siteConfig.search.param}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onFocus={() => setIsFocused(true)}
          onKeyDown={(event) => {
            if (event.key === "Escape") setIsFocused(false);
          }}
          placeholder={
            isDesktop
              ? "Search for gadgets, accessories and more..."
              : "Search products..."
          }
          aria-label="Search products"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={showSuggestions}
          aria-controls={resultsId}
          autoComplete="off"
          enterKeyHint="search"
          maxLength={100}
          className={`w-full bg-transparent text-secondary-content placeholder:text-secondary-content/60 focus:outline-none ${
            isDesktop ? "px-4 py-2.5 text-sm" : "px-3 py-2 text-sm"
          }`}
        />
        <button
          type="submit"
          aria-label="Search"
          className={`flex items-center justify-center gap-2 bg-primary font-bold text-primary-content transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-secondary-content ${
            isDesktop ? "px-6 py-2.5 text-xs uppercase tracking-wider" : "px-4 py-2"
          }`}
        >
          <Search className="h-4 w-4" aria-hidden="true" />
          {isDesktop && <span>Search</span>}
        </button>
      </form>

      {showSuggestions && (
        <div
          id={resultsId}
          role="listbox"
          aria-label="Product search suggestions"
          className="absolute left-0 right-0 top-full z-[80] mt-2 max-h-[28rem] overflow-y-auto rounded-xl border border-base-300 bg-base-100 text-base-content shadow-2xl"
        >
          {isLoading ? (
            <p className="p-4 text-sm text-base-content/60" role="status">
              Searching products...
            </p>
          ) : hasError ? (
            <p className="p-4 text-sm text-error" role="alert">
              Search suggestions are temporarily unavailable.
            </p>
          ) : results.length > 0 ? (
            <>
              {results.map((product) => (
                <Link
                  key={product.id}
                  href={`/products/${product.slug}`}
                  role="option"
                  aria-selected="false"
                  onClick={() => setIsFocused(false)}
                  className="flex items-center gap-3 border-b border-base-200 p-3 transition-colors last:border-b-0 hover:bg-base-200"
                >
                  <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-base-200">
                    {product.images[0]?.url ? (
                      <Image
                        src={product.images[0].url}
                        alt={product.images[0].alt || product.title}
                        fill
                        sizes="48px"
                        className="object-cover"
                      />
                    ) : (
                      <span className="flex h-full items-center justify-center text-xs text-base-content/40">
                        No image
                      </span>
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">
                      {product.title}
                    </span>
                    <span className="block truncate text-xs text-base-content/60">
                      {product.category.name}
                    </span>
                  </span>
                  <span className="shrink-0 text-sm font-bold text-primary">
                    ৳{product.price.toLocaleString("en-BD")}
                  </span>
                </Link>
              ))}
              <Link
                href={buildSearchUrl(trimmedQuery)}
                onClick={() => setIsFocused(false)}
                className="block p-3 text-center text-sm font-semibold text-primary hover:bg-base-200"
              >
                View all results
              </Link>
            </>
          ) : (
            <p className="p-4 text-sm text-base-content/60" role="status">
              No matching products found.
            </p>
          )}
        </div>
      )}
    </div>
  );
};

const SearchForm = ({ variant = "desktop" }: SearchFormProps) => (
  <Suspense fallback={<SearchFormFallback variant={variant} />}>
    <SearchFormWithParams variant={variant} />
  </Suspense>
);

const SearchFormWithParams = ({ variant = "desktop" }: SearchFormProps) => {
  const searchParams = useSearchParams();
  const currentSearchParams = searchParams.toString();
  const initialQuery = searchParams.get(siteConfig.search.param) ?? "";

  return (
    <SearchFormContent
      key={`${variant}:${initialQuery}`}
      variant={variant}
      initialQuery={initialQuery}
      currentSearchParams={currentSearchParams}
    />
  );
};

export default SearchForm;
