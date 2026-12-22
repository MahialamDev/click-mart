"use client";

import Image from "next/image";
import Link from "next/link";
import React from "react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-hot-toast";
import {
  Edit,
  Trash2,
  Package,
  Eye,
  Star,
} from "lucide-react";

import { Product } from "@/types/product";
import axiosInstance from "@/Hooks/axiosInstance";

interface ProductCardProps {
  product: Product;
}

const ProductCard = ({ product }: ProductCardProps) => {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const image = product.images?.[0]?.url;
  const profit =
    product.costPrice == null ? null : product.price - product.costPrice;

  const handleDelete = async () => {
    if (deleting) return;
    setDeleting(true);
    try {
      const response = await axiosInstance.delete(`/products/${product.id}`);
      if (!response.data?.success) {
        throw new Error(response.data?.message || "Product could not be deleted.");
      }
      toast.success("Product deleted.");
      setIsDeleteConfirmOpen(false);
      router.refresh();
    } catch (error) {
      console.error("Failed to delete dashboard product:", error);
      toast.error(
        error instanceof Error
          ? error.message
          : "Product could not be deleted.",
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      {/* ==================== MOBILE LAYOUT (Box / Card View) ==================== */}
      <div className="block md:hidden card overflow-hidden border border-base-300 bg-base-100 shadow-sm transition hover:shadow-md">
        {/* Product Image */}
        <figure className="relative h-52 w-full bg-base-200">
          {image ? (
            <Image
              src={image}
              alt={product.images?.[0]?.alt || product.title}
              fill
              className="object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <Package size={50} className="opacity-30" />
            </div>
          )}

          {/* Stock Badge */}
          <div className="absolute right-3 top-3">
            {product.stock > 0 ? (
              <span className="badge badge-success badge-sm font-medium">
                {product.stock} in stock
              </span>
            ) : (
              <span className="badge badge-error badge-sm font-medium">
                Out of stock
              </span>
            )}
          </div>
        </figure>

        {/* Card Body */}
        <div className="card-body gap-3 p-4">
          {/* Category + Brand */}
          <div className="flex items-center justify-between gap-2">
            <span className="badge badge-primary badge-outline text-xs">
              {product.category?.name}
            </span>
            <span className="text-xs opacity-60 font-medium">
              {product.brand}
            </span>
          </div>

          {/* Title */}
          <h2 className="card-title line-clamp-1 text-base font-bold">
            {product.title}
          </h2>

          {/* SKU */}
          <p className="text-xs opacity-60">SKU: {product.sku}</p>

          {/* Price */}
          <div className="flex items-end gap-2">
            <span className="text-xl font-bold text-base-content">
              ৳{product.price}
            </span>
            {product.originalPrice != null &&
              product.originalPrice > product.price && (
              <span className="text-xs text-base-content/50 line-through">
                ৳{product.originalPrice}
              </span>
            )}
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 gap-2.5 border-y border-base-300 py-3.5 text-xs">
            <div>
              <p className="opacity-60">Cost Price</p>
              <p className="font-semibold">
                {product.costPrice == null ? "N/A" : `৳${product.costPrice}`}
              </p>
            </div>
            <div>
              <p className="opacity-60">Profit / Item</p>
              <p
                className={`font-semibold ${
                  profit != null && profit > 0 ? "text-success" : "text-error"
                }`}
              >
                {profit == null ? "N/A" : `৳${profit}`}
              </p>
            </div>
            <div>
              <p className="opacity-60">Sold</p>
              <p className="font-semibold">{product.totalSold}</p>
            </div>
            <div>
              <p className="opacity-60">Rating</p>
              <p className="font-semibold">
                ⭐ {product.rating} ({product.totalReviews})
              </p>
            </div>
          </div>

          {/* Added By */}
          <div className="text-xs">
            <p className="opacity-60">Added by</p>
            <p className="font-medium">{product.addedBy?.name}</p>
          </div>

          {/* Actions */}
          <div className="card-actions grid grid-cols-3 gap-2 pt-2">
            <Link
              href={`/products/${product.slug}`}
              className="btn btn-outline btn-sm"
            >
              <Eye size={16} />
            </Link>
            <Link
              href={`/dashboard/products/add-products?edit=${encodeURIComponent(product.id)}`}
              className="btn btn-primary btn-sm"
            >
              <Edit size={16} />
              Edit
            </Link>
            <button
              className="btn btn-error btn-sm"
              type="button"
              disabled={deleting}
              onClick={() => setIsDeleteConfirmOpen(true)}
              aria-label={`Delete ${product.title}`}
            >
              {deleting ? <span className="loading loading-spinner loading-xs" /> : <Trash2 size={16} />}
            </button>
          </div>
        </div>
      </div>

      {/* ==================== DESKTOP LAYOUT (Horizontal Row View) ==================== */}
      <div className="hidden md:flex items-center justify-between border-b border-base-300 bg-base-100 p-4 transition hover:bg-base-200/50">
        
        {/* Left: Product Info + Image */}
        <div className="flex items-center gap-4 w-1/3">
          <div className="relative h-16 w-16 shrink-0 rounded-lg overflow-hidden border border-base-300 bg-base-200">
            {image ? (
              <Image
                src={image}
                alt={product.images?.[0]?.alt || product.title}
                fill
                className="object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <Package size={24} className="opacity-30" />
              </div>
            )}
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="badge badge-primary badge-outline text-[10px] px-1.5 py-0.5">
                {product.category?.name}
              </span>
              <span className="text-xs opacity-60">{product.brand}</span>
            </div>
            <h3 className="font-bold text-sm line-clamp-1">{product.title}</h3>
            <p className="text-xs opacity-50">SKU: {product.sku}</p>
          </div>
        </div>

        {/* Center-Left: Stock & Rating */}
        <div className="flex items-center gap-6 w-1/5">
          <div>
            <p className="text-xs opacity-50">Stock</p>
            {product.stock > 0 ? (
              <span className="badge badge-success badge-sm font-medium mt-0.5">
                {product.stock} in stock
              </span>
            ) : (
              <span className="badge badge-error badge-sm font-medium mt-0.5">
                Out of stock
              </span>
            )}
          </div>
          <div>
            <p className="text-xs opacity-50">Rating</p>
            <div className="flex items-center gap-1 text-xs font-semibold mt-1">
              <Star size={12} className="fill-warning text-warning" />
              <span>{product.rating}</span>
              <span className="opacity-50">({product.totalReviews})</span>
            </div>
          </div>
        </div>

        {/* Center-Right: Pricing & Profit */}
        <div className="flex items-center gap-6 w-1/4">
          <div>
            <p className="text-xs opacity-50">Selling Price</p>
            <div className="flex items-baseline gap-1.5">
              <span className="font-bold text-base-content text-base">৳{product.price}</span>
              {product.originalPrice != null &&
                product.originalPrice > product.price && (
                <span className="text-xs text-base-content/50 line-through">
                  ৳{product.originalPrice}
                </span>
              )}
            </div>
          </div>
          <div>
            <p className="text-xs opacity-50">Profit/Cost</p>
            <p className="text-xs font-semibold">
              <span
                className={profit != null && profit > 0 ? "text-success" : "text-error"}
              >
                {profit == null ? "N/A" : `${profit > 0 ? "+" : ""}৳${profit}`}
              </span>{" "}
              <span className="opacity-40">
                / {product.costPrice == null ? "N/A" : `৳${product.costPrice}`}
              </span>
            </p>
          </div>
        </div>

        {/* Right: Added By & Action Buttons */}
        <div className="flex items-center justify-end gap-4 w-1/5">
          <div className="text-right hidden lg:block">
            <p className="text-xs opacity-50">Added By</p>
            <p className="text-xs font-medium">{product.addedBy?.name}</p>
          </div>
          
          <div className="flex items-center gap-1.5">
            <Link
              href={`/products/${product.slug}`}
              className="btn btn-ghost btn-square btn-sm"
              title="View Product"
            >
              <Eye size={18} />
            </Link>
            <Link
              href={`/dashboard/products/add-products?edit=${encodeURIComponent(product.id)}`}
              title="Edit product"
              className="btn btn-primary btn-square btn-sm"
            >
              <Edit size={16} />
            </Link>
            <button
              className="btn btn-error btn-square btn-sm"
              type="button"
              disabled={deleting}
              onClick={() => setIsDeleteConfirmOpen(true)}
              aria-label={`Delete ${product.title}`}
            >
              {deleting ? <span className="loading loading-spinner loading-xs" /> : <Trash2 size={16} />}
            </button>
          </div>
        </div>

      </div>

      {isDeleteConfirmOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget && !deleting) {
              setIsDeleteConfirmOpen(false);
            }
          }}
        >
          <div
            className="w-full max-w-md overflow-hidden rounded-3xl border border-base-300 bg-base-100 text-base-content shadow-2xl"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-product-title"
            aria-describedby="delete-product-description"
          >
            <div className="border-b border-base-300 bg-error/5 px-6 pb-5 pt-7 sm:px-7">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-error/10 text-error">
                <Trash2 size={26} />
              </div>
              <h2
                id="delete-product-title"
                className="text-center text-xl font-bold"
              >
                Delete this product?
              </h2>
              <p
                id="delete-product-description"
                className="mt-2 text-center text-sm text-base-content/60"
              >
                This product will be permanently removed from your store.
              </p>
            </div>

            <div className="space-y-5 px-6 py-5 sm:px-7">
              <div className="rounded-2xl border border-base-300 bg-base-200/60 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-base-content/50">
                  Product
                </p>
                <p className="mt-1 truncate font-semibold">{product.title}</p>
                <p className="mt-1 text-xs text-base-content/60">
                  SKU: {product.sku}
                </p>
              </div>

              <p className="text-center text-xs text-base-content/60">
                This action cannot be undone.
              </p>

              <div className="flex flex-col-reverse gap-3 sm:flex-row">
                <button
                  type="button"
                  className="btn btn-ghost flex-1"
                  disabled={deleting}
                  onClick={() => setIsDeleteConfirmOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-error flex-1"
                  disabled={deleting}
                  onClick={() => void handleDelete()}
                >
                  {deleting ? (
                    <>
                      <span className="loading loading-spinner loading-sm" />
                      Deleting...
                    </>
                  ) : (
                    <>
                      <Trash2 size={16} />
                      Yes, delete
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ProductCard;