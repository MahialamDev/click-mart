import React from 'react';
import Link from 'next/link';
import { BadgeCheck, Star } from 'lucide-react';
import type { ProductStore } from '@/types/store';

interface ProductInfoProps {
  title: string;
  brand: string;
  sku: string;
  rating: number;
  totalReviews: number;
  totalSold: number;
  stock: number;
  price: number;
  originalPrice?: number | null;
  store?: ProductStore | null;
}

const ProductInfo = ({
  title,
  brand,
  sku,
  rating,
  totalReviews,
  totalSold,
  stock,
  price,
  originalPrice,
  store,
}: ProductInfoProps) => {
  return (
    <div className="space-y-6">
      {/* Title & Brand Meta */}
      <div>
        <div className="flex items-center justify-between text-xs text-base-content/60 mb-2">
          <span>
            Brand: <strong className="text-base-content">{brand}</strong>
          </span>
          <span>SKU: {sku}</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-base-content leading-snug">
          {title}
        </h1>
        {store?.status === 'APPROVED' && (
          <Link
            href={`/store/${store.slug}`}
            className="badge badge-primary badge-outline mt-3 gap-1"
            aria-label={`Visit ${store.name} store`}
          >
            <BadgeCheck className="h-4 w-4" aria-hidden="true" />
            {store.name}
          </Link>
        )}
      </div>

      {/* Ratings and Stock */}
      <div className="flex flex-wrap items-center gap-4 text-xs">
        <div className="flex items-center gap-1 bg-warning/10 px-2.5 py-1 rounded-lg text-warning font-bold">
          <Star className="w-4 h-4 fill-warning text-warning" />
          <span>{rating}</span>
          <span className="text-base-content/60 font-normal">
            ({totalReviews} reviews)
          </span>
        </div>
        <div className="text-base-content/70">
          <strong className="text-base-content">{totalSold}</strong> Sold
        </div>
        <div
          className={`badge ${
            stock > 0 ? 'badge-success' : 'badge-error'
          } font-semibold`}
        >
          {stock > 0 ? `In Stock (${stock} left)` : 'Out of Stock'}
        </div>
      </div>

      {/* Price Block */}
      <div className="flex items-baseline gap-3 p-4 bg-base-200/40 rounded-2xl border border-base-200">
        <span className="text-3xl font-black text-base-content">
          ${price.toFixed(2)}
        </span>
        {originalPrice && originalPrice > price && (
          <span className="text-base text-base-content/40 line-through">
            ${originalPrice.toFixed(2)}
          </span>
        )}
      </div>
    </div>
  );
};

export default ProductInfo;