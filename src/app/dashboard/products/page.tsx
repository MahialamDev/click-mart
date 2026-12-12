import axiosInstance from "@/Hooks/axiosInstance";
import Link from "next/link";
import React from "react";
import ProductCard from "./ProductCard";
import { Product } from "@/types/product";

const AdminProductsPage = async () => {
  let products: Product[] = [];
  let loadError = false;

  try {
    const response = await axiosInstance.get("/products");
    products = response?.data?.data || [];
  } catch (error) {
    console.error("Failed to fetch dashboard products:", error);
    loadError = true;
  }

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex items-center justify-between">
        
        <div>
          <h1 className="text-2xl font-bold">
            Products
          </h1>

          <p className="text-sm opacity-60">
            Manage all your products
          </p>
        </div>

        <Link
          href="/dashboard/products/add-products"
          className="btn btn-primary"
        >
          + Add Product
        </Link>

      </div>

      {/* Product Count */}
      <div className="text-sm opacity-70">
        Total Products: {products.length}
      </div>

      {/* Products */}
      {loadError ? (
        <div role="alert" className="flex min-h-60 items-center justify-center rounded-box border border-error/30 bg-base-100">
          <p>Products could not be loaded. Please try again in a moment.</p>
        </div>
      ) : products.length > 0 ? (
        <div className="grid grid-cols-1 gap-5">
          
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
            />
          ))}

        </div>
      ) : (
        <div className="flex min-h-60 items-center justify-center rounded-box border border-dashed border-base-300 bg-base-100">
          
          <div className="text-center">
            <h3 className="text-lg font-semibold">
              No Products Found
            </h3>

            <p className="text-sm opacity-60">
              Add your first product to get started.
            </p>
          </div>

        </div>
      )}

    </div>
  );
};

export default AdminProductsPage;