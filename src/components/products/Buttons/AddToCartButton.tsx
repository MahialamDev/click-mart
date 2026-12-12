"use client";

import { ShoppingBag } from "lucide-react";
import { useState } from "react";
import { toast } from "react-hot-toast";
import axiosInstance from "@/Hooks/axiosInstance";

export default function AddToCartButton({ productId }: { productId: string }) {
  const [isAdding, setIsAdding] = useState(false);

  const handleAddToCart = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault(); // Prevents navigating Link wrapper
    setIsAdding(true);
    try {
      const response = await axiosInstance.post("/cart", { productId });
      if (!response.data?.success) {
        throw new Error(response.data?.message || "Unable to add product to cart.");
      }
      toast.success("Added To Cart");
    } catch (error) {
      console.error("Failed to add product to cart:", error);
      toast.error("Unable to add product to cart.");
    } finally {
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