"use client";

import { ShoppingBag } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "react-hot-toast";
import {
  addAuthenticatedCartItem,
  addGuestCartItem,
} from "@/lib/guest-cart";
import { useSelector } from "react-redux";
import type { RootState } from "@/redux/store";
import type { Product } from "@/types/product";

export default function AddToCartButton({ product }: { product: Product }) {
  const [isAdding, setIsAdding] = useState(false);
  const isAddingRef = useRef(false);
  const userId = useSelector((state: RootState) => state.auth.user?.id);

  const handleAddToCart = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault(); // Prevents navigating Link wrapper
    if (isAddingRef.current) return;
    isAddingRef.current = true;
    setIsAdding(true);
    try {
      if (!userId) {
        addGuestCartItem(product.id, 1, null, product.stock, {
          id: product.id,
          title: product.title,
          price: product.price,
          originalPrice: product.originalPrice,
          sku: product.sku,
          storeId: product.storeId ?? null,
          stock: product.stock,
          images: product.images.map(({ url }) => ({ url })),
        });
      } else {
        await addAuthenticatedCartItem(product.id, 1, null);
      }
      toast.success("Added To Cart");
    } catch (error) {
      console.error("Failed to add product to cart:", error);
      toast.error("Unable to add product to cart.");
    } finally {
      isAddingRef.current = false;
      setIsAdding(false);
    }
  };

  return (
    <button
      type="button"
      aria-label="Add to cart"
      onClick={handleAddToCart}
      disabled={isAdding}
      className="btn btn-primary btn-sm rounded-xl px-3 hover:scale-105 transition-transform"
    >
      {isAdding ? <span className="loading loading-spinner loading-xs" /> : <ShoppingBag className="w-4 h-4" />}
    </button>
  );
}