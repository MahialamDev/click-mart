'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ChevronLeft,
  ChevronRight,
  Menu,
  Pause,
  Play,
  ShoppingBag,
} from 'lucide-react';
import axiosInstance from '@/Hooks/axiosInstance';
import type { Category, Product } from '@/types/product';
import { useSiteSettings } from '@/Provider/SiteSettingsProvider';

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data?: T;
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Unknown error.';
}

function getDiscountPercent(product: Product): number | null {
  if (
    product.originalPrice === null ||
    product.originalPrice <= product.price ||
    product.originalPrice <= 0
  ) {
    return null;
  }

  return Math.round(
    ((product.originalPrice - product.price) / product.originalPrice) * 100,
  );
}

function formatPrice(price: number): string {
  return `৳${price.toLocaleString('en-BD', { maximumFractionDigits: 0 })}`;
}

const HeroSection = () => {
  const { settings } = useSiteSettings();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [productsError, setProductsError] = useState('');
  const [categoriesError, setCategoriesError] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  useEffect(() => {
    let active = true;

    const loadHeroContent = async () => {
      const [productsResult, categoriesResult] = await Promise.allSettled([
        axiosInstance
          .get<ApiResponse<Product[]>>('/products?sort=newest&limit=6')
          .then((response) => {
            if (!response.data.success || !Array.isArray(response.data.data)) {
              throw new Error(response.data.message || 'Invalid products response.');
            }
            return response.data.data;
          }),
        axiosInstance
          .get<ApiResponse<Category[]>>('/products/categories')
          .then((response) => {
            if (!response.data.success || !Array.isArray(response.data.data)) {
              throw new Error(response.data.message || 'Invalid categories response.');
            }
            return response.data.data;
          }),
      ]);

      if (!active) return;

      if (productsResult.status === 'fulfilled') {
        setProducts(productsResult.value);
      } else {
        const message = getErrorMessage(productsResult.reason);
        setProductsError('Featured products could not be loaded.');
        console.error('Failed to load homepage featured products:', message);
      }

      if (categoriesResult.status === 'fulfilled') {
        setCategories(categoriesResult.value.slice(0, 8));
      } else {
        const message = getErrorMessage(categoriesResult.reason);
        setCategoriesError('Categories could not be loaded.');
        console.error('Failed to load homepage categories:', message);
      }

      setProductsLoading(false);
      setCategoriesLoading(false);
    };

    void loadHeroContent();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (products.length < 2 || isPaused || isHovered || isFocused) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const intervalId = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % products.length);
    }, 6000);

    return () => window.clearInterval(intervalId);
  }, [isFocused, isHovered, isPaused, products.length]);

  const activeProduct = products[activeIndex];
  const promoProducts = products.slice(1, 3);

  const showPreviousProduct = () => {
    setActiveIndex((index) => (index - 1 + products.length) % products.length);
  };

  const showNextProduct = () => {
    setActiveIndex((index) => (index + 1) % products.length);
  };

  return (
    <section className="bg-base-200/50 py-6">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <aside className="hidden overflow-hidden rounded-xl border border-base-300 bg-base-100 shadow-sm lg:col-span-3 lg:block">
            <div className="flex items-center gap-2 bg-primary px-4 py-3.5 text-sm font-bold uppercase tracking-wider text-primary-content">
              <Menu className="h-5 w-5" aria-hidden="true" />
              <span>Shop By Categories</span>
            </div>
            {categoriesLoading ? (
              <ul className="space-y-3 p-4" aria-label="Loading categories">
                {[1, 2, 3, 4, 5, 6].map((item) => (
                  <li key={item} className="skeleton h-5 w-full" />
                ))}
              </ul>
            ) : categoriesError ? (
              <p className="p-4 text-sm text-error" role="alert">
                {categoriesError}
              </p>
            ) : (
              <ul className="divide-y divide-base-200 text-sm font-medium">
                {categories.map((category) => (
                  <li key={category.id}>
                    <Link
                      href={`/products?category=${encodeURIComponent(category.slug)}`}
                      className="flex items-center justify-between px-4 py-2.5 transition-colors hover:bg-base-200/60 hover:text-base-content motion-reduce:transition-none"
                    >
                      <span>{category.name}</span>
                      <ChevronRight
                        className="h-4 w-4 text-base-content/40"
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </aside>

          <div className="space-y-4 lg:col-span-9 lg:space-y-6">
            <div
              className="relative min-h-[360px] overflow-hidden rounded-2xl bg-secondary text-secondary-content shadow-lg sm:min-h-[420px]"
              onMouseEnter={() => setIsHovered(true)}
              onMouseLeave={() => setIsHovered(false)}
              onFocusCapture={() => setIsFocused(true)}
              onBlurCapture={(event) => {
                const nextTarget = event.relatedTarget;
                if (
                  !(nextTarget instanceof Node) ||
                  !event.currentTarget.contains(nextTarget)
                ) {
                  setIsFocused(false);
                }
              }}
              aria-roledescription="carousel"
              aria-label="Featured products"
            >
              {settings.heroBannerUrl && (
                <Image
                  src={settings.heroBannerUrl}
                  alt=""
                  fill
                  priority
                  sizes="(min-width: 1024px) 75vw, 100vw"
                  className="object-cover opacity-25"
                  aria-hidden="true"
                />
              )}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-br from-secondary/90 via-secondary/70 to-base-200/20"
              />
              <div
                aria-hidden="true"
                className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-primary/10 blur-3xl"
              />

              {productsLoading ? (
                <div className="relative z-10 grid min-h-[360px] animate-pulse grid-cols-1 items-center gap-4 p-8 sm:min-h-[420px] sm:p-12 md:grid-cols-2">
                  <div className="space-y-4">
                    <div className="skeleton h-5 w-28" />
                    <div className="skeleton h-10 w-full" />
                    <div className="skeleton h-10 w-4/5" />
                    <div className="skeleton h-5 w-2/3" />
                    <div className="skeleton h-11 w-36" />
                  </div>
                  <div className="skeleton h-56 w-full bg-base-content/10 sm:h-72" />
                </div>
              ) : productsError ? (
                <div className="relative z-10 flex min-h-[360px] flex-col items-center justify-center gap-4 px-6 text-center sm:min-h-[420px]">
                  <p className="text-base text-secondary-content/80" role="alert">
                    {productsError}
                  </p>
                  <Link href="/products" className="btn btn-primary">
                    Browse all products
                  </Link>
                </div>
              ) : activeProduct ? (
                <div
                  key={activeProduct.id}
                  className="hero-content-enter relative z-10 grid min-h-[360px] grid-cols-1 items-center gap-3 p-7 sm:min-h-[420px] sm:p-12 md:grid-cols-2"
                  aria-live="polite"
                >
                  <div className="space-y-4 text-center md:text-left">
                    <div className="flex flex-wrap items-center justify-center gap-2 md:justify-start">
                      <span className="badge badge-primary font-bold">
                        {activeProduct.category.name}
                      </span>
                      {getDiscountPercent(activeProduct) !== null && (
                        <span className="badge badge-error text-error-content">
                          Save {getDiscountPercent(activeProduct)}%
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-semibold uppercase tracking-[0.18em] text-secondary-content/70">
                      Featured from {activeProduct.brand}
                    </p>
                    <h1 className="text-3xl font-black leading-tight text-secondary-content sm:text-4xl lg:text-5xl">
                      {settings.heroTitle || activeProduct.title}
                    </h1>
                    <p className="mx-auto line-clamp-2 max-w-lg text-sm leading-relaxed text-secondary-content/75 md:mx-0">
                      {settings.heroSubtitle || activeProduct.description}
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-3 md:justify-start">
                      <span className="text-2xl font-black text-primary">
                        {formatPrice(activeProduct.price)}
                      </span>
                      {activeProduct.originalPrice !== null &&
                        activeProduct.originalPrice > activeProduct.price && (
                          <span className="text-sm text-secondary-content/60 line-through">
                            {formatPrice(activeProduct.originalPrice)}
                          </span>
                        )}
                    </div>
                    <Link
                      href={`/products/${activeProduct.slug}`}
                      className="btn btn-primary rounded-lg px-8 font-bold shadow-md transition-transform hover:-translate-y-0.5 motion-reduce:transform-none motion-reduce:transition-none"
                    >
                      SHOP NOW
                    </Link>
                  </div>

                  <Link
                    href={`/products/${activeProduct.slug}`}
                    className="relative mx-auto block h-48 w-full max-w-sm sm:h-64 md:h-80"
                    aria-label={`View ${activeProduct.title}`}
                    tabIndex={-1}
                  >
                    {activeProduct.images[0]?.url ? (
                      <Image
                        src={activeProduct.images[0].url}
                        alt={activeProduct.images[0].alt || activeProduct.title}
                        fill
                        priority={activeIndex === 0}
                        sizes="(min-width: 1024px) 40vw, 90vw"
                        className="hero-image-float object-contain drop-shadow-2xl"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <ShoppingBag
                          className="hero-image-float h-28 w-28 text-primary/70"
                          aria-hidden="true"
                        />
                      </div>
                    )}
                  </Link>
                </div>
              ) : (
                <div className="relative z-10 flex min-h-[360px] flex-col items-center justify-center gap-4 px-6 text-center sm:min-h-[420px]">
                  <ShoppingBag className="h-12 w-12 text-primary" aria-hidden="true" />
                  <p className="text-lg font-semibold">Featured products are coming soon.</p>
                  <Link href="/products" className="btn btn-primary">
                    Browse all products
                  </Link>
                </div>
              )}

              {!productsLoading && !productsError && products.length > 1 && (
                <div className="absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 sm:bottom-6">
                  <button
                    type="button"
                    onClick={showPreviousProduct}
                    className="btn btn-circle btn-sm btn-ghost text-secondary-content hover:bg-secondary-content/10"
                    aria-label="Previous featured product"
                  >
                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                  </button>
                  {products.map((product, index) => (
                    <button
                      key={product.id}
                      type="button"
                      onClick={() => setActiveIndex(index)}
                      className={`h-2.5 rounded-full transition-all motion-reduce:transition-none ${
                        index === activeIndex
                          ? 'w-7 bg-primary'
                          : 'w-2.5 bg-secondary-content/40 hover:bg-secondary-content/70'
                      }`}
                      aria-label={`Show featured product ${index + 1}`}
                      aria-current={index === activeIndex}
                    />
                  ))}
                  <button
                    type="button"
                    onClick={showNextProduct}
                    className="btn btn-circle btn-sm btn-ghost text-secondary-content hover:bg-secondary-content/10"
                    aria-label="Next featured product"
                  >
                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsPaused((paused) => !paused)}
                    className="btn btn-circle btn-sm btn-ghost text-secondary-content hover:bg-secondary-content/10"
                    aria-label={isPaused ? 'Play featured products' : 'Pause featured products'}
                  >
                    {isPaused ? (
                      <Play className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Pause className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              )}
            </div>

            {promoProducts.length > 0 && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {promoProducts.map((product, index) => {
                  const discount = getDiscountPercent(product);
                  return (
                    <Link
                      key={product.id}
                      href={`/products/${product.slug}`}
                      className={`relative flex min-h-[140px] items-center justify-between overflow-hidden rounded-xl p-5 shadow-sm transition-transform hover:-translate-y-1 motion-reduce:transform-none motion-reduce:transition-none sm:p-6 ${
                        index === 0
                          ? 'bg-primary text-primary-content'
                          : 'bg-secondary text-secondary-content'
                      }`}
                    >
                      <div className="relative z-10 max-w-[62%] space-y-2">
                        <span className="text-xs font-bold uppercase tracking-wider opacity-80">
                          {discount ? `Save ${discount}%` : 'Featured pick'}
                        </span>
                        <h2 className="line-clamp-2 text-base font-extrabold leading-snug sm:text-lg">
                          {product.title}
                        </h2>
                        <span className="text-sm font-bold">{formatPrice(product.price)}</span>
                      </div>
                      <div className="relative h-24 w-24 shrink-0 sm:h-28 sm:w-28">
                        {product.images[0]?.url ? (
                          <Image
                            src={product.images[0].url}
                            alt={product.images[0].alt || product.title}
                            fill
                            sizes="112px"
                            className="hero-image-float object-contain"
                          />
                        ) : (
                          <ShoppingBag
                            className="hero-image-float h-full w-full p-5 opacity-60"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
