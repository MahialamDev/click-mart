'use client';

import React, { useRef, useState } from 'react';
import { ShoppingCart, Heart, Share2, Check } from 'lucide-react';
import { ProductColor } from '@/types/product';
import { toast } from 'react-hot-toast';
import { useRouter } from 'next/navigation';
import { useSelector } from 'react-redux';
import type { RootState } from '@/redux/store';
import {
  addAuthenticatedCartItem,
  addGuestCartItem,
} from '@/lib/guest-cart';

interface ProductActionsProps {
  colors: ProductColor[];
  stock: number;
  product: {
    id: string;
    title: string;
    price: number;
    originalPrice: number | null;
    sku: string;
    storeId?: string | null;
    stock: number;
    images: { url: string }[];
  };
}

const ProductActions = ({ colors, stock, product }: ProductActionsProps) => {
  const [selectedColor, setSelectedColor] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [activeAction, setActiveAction] = useState<'cart' | 'checkout' | null>(
    null,
  );
  const actionInProgress = useRef(false);
  const router = useRouter();
  const userId = useSelector((state: RootState) => state.auth.user?.id);
  const isBusy = activeAction !== null;

  const handleQuantityChange = (type: 'inc' | 'dec') => {
    if (type === 'inc' && quantity < stock) setQuantity((prev) => prev + 1);
    if (type === 'dec' && quantity > 1) setQuantity((prev) => prev - 1);
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: window.document.title,
          url: window.location.href,
        });
      } catch (err) {
        console.error('Share failed', err);
      }
    } else {
      try {
        await navigator.clipboard.writeText(window.location.href);
        toast.success('Link copied to clipboard!');
      } catch (error) {
        console.error('Failed to copy product link', error);
        toast.error('Unable to copy link.');
      }
    }
  };

  const addSelectedProductToCart = async () => {
    const color = colors[selectedColor]?.name ?? null;
    if (!userId) {
      addGuestCartItem(product.id, quantity, color, product.stock, {
        id: product.id,
        title: product.title,
        price: product.price,
        originalPrice: product.originalPrice,
        sku: product.sku,
        storeId: product.storeId ?? null,
        stock: product.stock,
        images: product.images.map(({ url }) => ({ url })),
      });
      return;
    }

    await addAuthenticatedCartItem(product.id, quantity, color);
  };

  const handleAddToCart = async () => {
    if (actionInProgress.current) return;
    actionInProgress.current = true;
    setActiveAction('cart');
    try {
      await addSelectedProductToCart();
      toast.success('Added To Cart');
    } catch (error) {
      console.error('Failed to add product to cart', error);
      toast.error('Unable to add product to cart.');
    } finally {
      actionInProgress.current = false;
      setActiveAction(null);
    }
  };

  const handleBuyNow = async () => {
    if (actionInProgress.current) return;
    actionInProgress.current = true;
    setActiveAction('checkout');
    try {
      await addSelectedProductToCart();
      router.push('/checkout');
    } catch (error) {
      console.error('Failed to start checkout from product details', error);
      toast.error('Unable to proceed to checkout. Please try again.');
    } finally {
      actionInProgress.current = false;
      setActiveAction(null);
    }
  };

  return (
    <div className="space-y-6 pt-2">
      {/* Color Selector */}
      {colors.length > 0 && (
        <div className="space-y-2">
          <label className="text-xs font-bold text-base-content uppercase tracking-wider block mb-3">
            Color:{' '}
            <span className="font-semibold text-base-content">
              {colors[selectedColor]?.name}
            </span>
          </label>
          <div className="flex items-center gap-3">
            {colors.map((color, idx) => (
              <button
                key={color.id || idx}
                type="button"
                onClick={() => setSelectedColor(idx)}
                disabled={isBusy}
                style={
                  !color.className
                    ? { backgroundColor: color.name.toLowerCase() }
                    : undefined
                }
                className={`w-8 h-8 rounded-full ${
                  color.className || ''
                } flex items-center justify-center border-2 transition-all ${
                  selectedColor === idx
                    ? 'ring-2 ring-primary ring-offset-2 border-primary'
                    : 'border-base-300'
                }`}
              >
                {selectedColor === idx && (
                  <Check className="w-4 h-4 text-white drop-shadow-sm" />
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Quantity & Core Buttons */}
      <div className="space-y-4">
        <div className="flex items-center gap-4">
          <div className="flex items-center border border-base-300 rounded-xl bg-base-100">
            <button
              type="button"
              onClick={() => handleQuantityChange('dec')}
              className="btn btn-ghost btn-sm px-3 rounded-l-xl font-bold text-lg"
              disabled={isBusy || quantity <= 1}
            >
              -
            </button>
            <span className="w-12 text-center font-bold text-sm">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => handleQuantityChange('inc')}
              className="btn btn-ghost btn-sm px-3 rounded-r-xl font-bold text-lg"
              disabled={isBusy || quantity >= stock}
            >
              +
            </button>
          </div>

          <button
            onClick={handleAddToCart}
            type="button"
            className="btn btn-primary flex-1 gap-2 rounded-xl font-bold shadow-lg shadow-primary/20"
            disabled={stock <= 0 || isBusy}
          >
            {activeAction === 'cart' ? (
              <span className="loading loading-spinner loading-sm" />
            ) : (
              <ShoppingCart className="w-5 h-5" />
            )}
            {activeAction === 'cart' ? 'Adding...' : 'Add to Cart'}
          </button>

          <button
            type="button"
            aria-label="Wishlist"
            className="btn btn-outline border-base-300 rounded-xl"
          >
            <Heart className="w-5 h-5" />
          </button>

          <button
            type="button"
            aria-label="Share"
            onClick={handleShare}
            className="hidden md:inline-flex btn btn-outline border-base-300 rounded-xl"
          >
            <Share2 className="w-5 h-5" />
          </button>
        </div>

        {/* Buy Now Bar */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="btn btn-primary flex-1 font-bold rounded-xl"
            onClick={handleBuyNow}
            disabled={stock <= 0 || isBusy}
          >
            {activeAction === 'checkout' ? (
              <>
                <span className="loading loading-spinner loading-sm" />
                Preparing checkout...
              </>
            ) : (
              'Buy Now'
            )}
          </button>
          <button
            type="button"
            aria-label="Share Mobile"
            onClick={handleShare}
            className="md:hidden inline-flex btn btn-outline border-base-300 rounded-xl"
          >
            <Share2 className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProductActions;