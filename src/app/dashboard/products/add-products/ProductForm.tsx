"use client";

import axiosInstance from "@/Hooks/axiosInstance";
import { RootState } from "@/redux/store";
import React, { useEffect, useState } from "react";
import {
  Controller,
  SubmitHandler,
  useFieldArray,
  useForm,
  useWatch,
} from "react-hook-form";
import { useSelector } from "react-redux";
import { isAxiosError } from "axios";
import ImageUpload from "@/components/UI/ImageUpload";
import { useRouter } from "next/navigation";

type Category = {
  id: string;
  name: string;
  slug: string;
};

type ProductFormData = {
  title: string;
  brand: string;
  categoryId: string;

  costPrice?: number;
  price: number;
  originalPrice?: number;
  discount?: string;

  stock: number;
  sku: string;
  description: string;

  images: {
    url: string;
    alt?: string;
  }[];

  colors: {
    name: string;
    className?: string;
  }[];

  features: {
    title: string;
  }[];
};

interface EditableProduct {
  title: string;
  brand: string;
  categoryId: string;
  costPrice: number | null;
  price: number;
  originalPrice: number | null;
  discount: string | null;
  stock: number;
  sku: string;
  description: string;
  images: { url: string; alt: string | null }[];
  colors: { name: string; className: string | null }[];
  features: { title: string }[];
}

interface ProductFormProps {
  productId: string | null;
}

const AddProductsPage = ({ productId }: ProductFormProps) => {
  // ==========================================
  // STATES
  // ==========================================

  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryLoading, setCategoryLoading] = useState(true);
  const [categoryError, setCategoryError] = useState(false);
  const [categoryRetry, setCategoryRetry] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploadingImages, setIsUploadingImages] = useState(false);
  const editId = productId;
  const [productLoading, setProductLoading] = useState(false);
  const [productLoadError, setProductLoadError] = useState("");
  const user = useSelector((state: RootState) => state.auth.user);
  const router = useRouter();

  // ==========================================
  // FORM
  // ==========================================

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isValid },
  } = useForm<ProductFormData>({
    mode: "onChange",

    defaultValues: {
      title: "",
      brand: "",
      categoryId: "",

      costPrice: undefined,
      price: 0,
      originalPrice: undefined,
      discount: "",

      stock: 0,
      sku: "",
      description: "",

      images: [],

      colors: [
        {
          name: "",
          className: "",
        },
      ],

      features: [
        {
          title: "",
        },
      ],
    },
  });

  // ==========================================
  // WATCH VALUES
  // ==========================================

  const sellingPrice = useWatch({ control, name: "price" });

  useEffect(() => {
    if (!editId) return;
    let active = true;
    const loadProduct = async () => {
      try {
        setProductLoading(true);
        setProductLoadError("");
        const response = await axiosInstance.get<{
          success: boolean;
          message?: string;
          data?: EditableProduct;
        }>(`/products/${editId}`);
        if (!response.data.success || !response.data.data) {
          throw new Error(response.data.message || "Product could not be loaded.");
        }
        const product = response.data.data;
        if (active) {
          reset({
            title: product.title,
            brand: product.brand,
            categoryId: product.categoryId,
            costPrice: product.costPrice ?? undefined,
            price: product.price,
            originalPrice: product.originalPrice ?? undefined,
            discount: product.discount ?? "",
            stock: product.stock,
            sku: product.sku,
            description: product.description,
            images: product.images.map(({ url, alt }) => ({
              url,
              ...(alt ? { alt } : {}),
            })),
            colors: product.colors.length
              ? product.colors.map(({ name, className }) => ({
                  name,
                  className: className ?? "",
                }))
              : [{ name: "", className: "" }],
            features: product.features.length
              ? product.features.map(({ title }) => ({ title }))
              : [{ title: "" }],
          });
        }
      } catch (error) {
        console.error("Failed to load product for editing:", error);
        if (active) {
          setProductLoadError(
            error instanceof Error ? error.message : "Product could not be loaded.",
          );
        }
      } finally {
        if (active) setProductLoading(false);
      }
    };
    void loadProduct();
    return () => {
      active = false;
    };
  }, [editId, reset]);

  // ==========================================
  // IMAGES
  // ==========================================

  // ==========================================
  // COLORS
  // ==========================================

  const {
    fields: colorFields,
    append: appendColor,
    remove: removeColor,
  } = useFieldArray({
    control,
    name: "colors",
  });

  // ==========================================
  // FEATURES
  // ==========================================

  const {
    fields: featureFields,
    append: appendFeature,
    remove: removeFeature,
  } = useFieldArray({
    control,
    name: "features",
  });

  // ==========================================
  // GET CATEGORIES
  // ==========================================

  useEffect(() => {
    let active = true;

    const fetchCategories = async () => {
      try {
        const response = await axiosInstance.get(
          "/products/categories"
        );

        if (!Array.isArray(response.data?.data)) {
          throw new Error("Category response was invalid.");
        }
        if (active) setCategories(response.data.data);
      } catch (error) {
        console.error("Category fetch error:", error);
        if (active) setCategoryError(true);
      } finally {
        if (active) setCategoryLoading(false);
      }
    };

    void fetchCategories();
    return () => {
      active = false;
    };
  }, [categoryRetry]);

  // ==========================================
  // SUBMIT
  // ==========================================

  const onSubmit: SubmitHandler<ProductFormData> = async (data) => {
    try {
      setIsSubmitting(true);

      // Backend expects categoryIds[]
      const productData = {
        title: data.title,
        brand: data.brand,

        categoryId: data.categoryId,

        costPrice:
          data.costPrice !== undefined && Number.isFinite(data.costPrice)
            ? data.costPrice
            : undefined,
        price: data.price,
        originalPrice:
          data.originalPrice !== undefined && Number.isFinite(data.originalPrice)
            ? data.originalPrice
            : undefined,
        discount: data.discount,

        stock: data.stock,
        sku: data.sku,
        description: data.description,

        images: data.images,
        colors: data.colors.filter((color) => color.name.trim()),
        features: data.features.filter((feature) => feature.title.trim()),
        addedById: user?.id,
      };

      const response = editId
        ? await axiosInstance.patch(`/products/${editId}`, productData)
        : await axiosInstance.post("/products", productData);
      if (!response.data?.success) {
        throw new Error(response.data?.message || "Product could not be saved.");
      }
      if (editId) {
        alert("Product updated successfully!");
        router.push("/dashboard/products");
        router.refresh();
      } else {
        alert("Product added successfully!");
        reset();
      }
    } catch (error: unknown) {
      console.error("Product creation failed.");
      const message = isAxiosError<{ message?: string }>(error)
        ? error.response?.data?.message
        : error instanceof Error
          ? error.message
          : undefined;
      alert(message || "Something went wrong");
    } finally {
      setIsSubmitting(false);
    }
  };

  // ==========================================
  // UI
  // ==========================================

  return (
    <div className="min-h-screen bg-base-200 p-4 md:p-8">
      <div className="mx-auto max-w-7xl">

        {/* =====================================
            HEADER
        ====================================== */}

        <div className="mb-8">
          <h1 className="text-2xl font-bold text-base-content">
            {editId ? "Edit Product" : "Add Product"}
          </h1>

          <p className="mt-1 text-sm text-base-content/60">
            {editId ? "Update product details and inventory" : "Add a new product to your store"}
          </p>
        </div>

        {productLoadError && (
          <div role="alert" className="alert alert-error mb-6">
            {productLoadError}
          </div>
        )}

        {productLoading ? (
          <div role="status" className="flex min-h-48 items-center justify-center">
            <span className="loading loading-spinner loading-lg text-primary" />
          </div>
        ) : (
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-6"
        >

          {/* =====================================
              BASIC INFORMATION
          ====================================== */}

          <section className="rounded-xl bg-base-100 p-5 shadow-sm md:p-6">
            <h2 className="mb-5 text-lg font-semibold text-base-content">
              Basic Information
            </h2>

            <div className="grid gap-5 md:grid-cols-2">

              {/* TITLE */}

              <div className="md:col-span-2">
                <label className="mb-1.5 block text-sm font-medium text-base-content">
                  Product Title
                </label>

                <input
                  {...register("title", {
                    required: "Product title is required",

                    minLength: {
                      value: 3,
                      message:
                        "Title must be at least 3 characters",
                    },

                    maxLength: {
                      value: 100,
                      message:
                        "Title cannot exceed 100 characters",
                    },
                  })}
                  placeholder="Beats Solo3 Wireless Headphones"
                  className="w-full rounded-lg border border-base-300 px-4 py-2.5 outline-none transition focus:border-primary focus:ring-1 focus:ring-primary"
                />

                {errors.title && (
                  <p className="mt-1 text-sm text-error">
                    {errors.title.message}
                  </p>
                )}
              </div>

              {/* BRAND */}

              <div>
                <label className="mb-1.5 block text-sm font-medium text-base-content">
                  Brand
                </label>

                <input
                  {...register("brand", {
                    required: "Brand is required",

                    minLength: {
                      value: 2,
                      message:
                        "Brand must be at least 2 characters",
                    },
                  })}
                  placeholder="Apple"
                  className="w-full rounded-lg border border-base-300 px-4 py-2.5 outline-none focus:border-primary"
                />

                {errors.brand && (
                  <p className="mt-1 text-sm text-error">
                    {errors.brand.message}
                  </p>
                )}
              </div>

              {/* CATEGORY */}

              <div>
                <label className="mb-1.5 block text-sm font-medium text-base-content">
                  Category
                </label>

                <select
                  {...register("categoryId", {
                    required: "Please select a category",
                  })}
                  disabled={categoryLoading}
                  className="w-full rounded-lg border border-base-300 bg-base-100 px-4 py-2.5 outline-none focus:border-primary"
                >
                  <option value="">
                    {categoryLoading
                      ? "Loading categories..."
                      : "Select category"}
                  </option>

                  {categories.map((category) => (
                    <option
                      key={category.id}
                      value={category.id}
                    >
                      {category.name}
                    </option>
                  ))}
                </select>

                {errors.categoryId && (
                  <p className="mt-1 text-sm text-error">
                    {errors.categoryId.message}
                  </p>
                )}
                {categoryError && (
                  <div className="mt-1 flex items-center gap-2 text-sm text-error">
                    <p role="alert">Categories could not be loaded.</p>
                    <button
                      type="button"
                      className="underline"
                      onClick={() => {
                        setCategoryError(false);
                        setCategoryLoading(true);
                        setCategoryRetry((attempt) => attempt + 1);
                      }}
                    >
                      Retry
                    </button>
                  </div>
                )}
              </div>

              {/* SKU */}

              <div>
                <label className="mb-1.5 block text-sm font-medium text-base-content">
                  SKU
                </label>

                <input
                  {...register("sku", {
                    required: "SKU is required",

                    minLength: {
                      value: 3,
                      message:
                        "SKU must be at least 3 characters",
                    },

                    pattern: {
                      value: /^[A-Za-z0-9-_]+$/,
                      message:
                        "Only letters, numbers, - and _ are allowed",
                    },
                  })}
                  placeholder="BEATS-S3-WHT"
                  className="w-full rounded-lg border border-base-300 px-4 py-2.5 uppercase outline-none focus:border-primary"
                />

                {errors.sku && (
                  <p className="mt-1 text-sm text-error">
                    {errors.sku.message}
                  </p>
                )}
              </div>

              {/* STOCK */}

              <div>
                <label className="mb-1.5 block text-sm font-medium text-base-content">
                  Stock
                </label>

                <input
                  type="number"
                  {...register("stock", {
                    required: "Stock is required",
                    valueAsNumber: true,

                    min: {
                      value: 0,
                      message:
                        "Stock cannot be negative",
                    },

                    validate: (value) =>
                      Number.isInteger(value) ||
                      "Stock must be a whole number",
                  })}
                  placeholder="15"
                  className="w-full rounded-lg border border-base-300 px-4 py-2.5 outline-none focus:border-primary"
                />

                {errors.stock && (
                  <p className="mt-1 text-sm text-error">
                    {errors.stock.message}
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* =====================================
              PRICING
          ====================================== */}

          <section className="rounded-xl bg-base-100 p-5 shadow-sm md:p-6">
            <h2 className="mb-5 text-lg font-semibold text-base-content">
              Pricing
            </h2>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">

              {/* COST PRICE */}

              <div>
                <label className="mb-1.5 block text-sm font-medium text-base-content">
                  Cost Price
                </label>

                <input
                  type="number"
                  step="0.01"
                  {...register("costPrice", {
                    valueAsNumber: true,

                    min: {
                      value: 0,
                      message:
                        "Cost price cannot be negative",
                    },

                    validate: (value) => {
                      if (
                        value === undefined ||
                        Number.isNaN(value)
                      ) {
                        return true;
                      }

                      return (
                        value <= sellingPrice ||
                        "Cost price cannot be greater than selling price"
                      );
                    },
                  })}
                  placeholder="120.00"
                  className="w-full rounded-lg border border-base-300 px-4 py-2.5 outline-none focus:border-primary"
                />

                {errors.costPrice && (
                  <p className="mt-1 text-sm text-error">
                    {errors.costPrice.message}
                  </p>
                )}
              </div>

              {/* SELLING PRICE */}

              <div>
                <label className="mb-1.5 block text-sm font-medium text-base-content">
                  Selling Price
                </label>

                <input
                  type="number"
                  step="0.01"
                  {...register("price", {
                    required:
                      "Selling price is required",

                    valueAsNumber: true,

                    min: {
                      value: 0.01,
                      message:
                        "Price must be greater than 0",
                    },
                  })}
                  placeholder="179.99"
                  className="w-full rounded-lg border border-base-300 px-4 py-2.5 outline-none focus:border-primary"
                />

                {errors.price && (
                  <p className="mt-1 text-sm text-error">
                    {errors.price.message}
                  </p>
                )}
              </div>

              {/* ORIGINAL PRICE */}

              <div>
                <label className="mb-1.5 block text-sm font-medium text-base-content">
                  Original Price
                </label>

                <input
                  type="number"
                  step="0.01"
                  {...register("originalPrice", {
                    valueAsNumber: true,

                    min: {
                      value: 0,
                      message:
                        "Original price cannot be negative",
                    },

                    validate: (value) => {
                      if (
                        value === undefined ||
                        Number.isNaN(value)
                      ) {
                        return true;
                      }

                      return (
                        value >= sellingPrice ||
                        "Original price should be greater than selling price"
                      );
                    },
                  })}
                  placeholder="199.99"
                  className="w-full rounded-lg border border-base-300 px-4 py-2.5 outline-none focus:border-primary"
                />

                {errors.originalPrice && (
                  <p className="mt-1 text-sm text-error">
                    {errors.originalPrice.message}
                  </p>
                )}
              </div>

              {/* DISCOUNT */}

              <div>
                <label className="mb-1.5 block text-sm font-medium text-base-content">
                  Discount
                </label>

                <input
                  {...register("discount", {
                    maxLength: {
                      value: 20,
                      message:
                        "Discount cannot exceed 20 characters",
                    },
                  })}
                  placeholder="10% OFF"
                  className="w-full rounded-lg border border-base-300 px-4 py-2.5 outline-none focus:border-primary"
                />

                {errors.discount && (
                  <p className="mt-1 text-sm text-error">
                    {errors.discount.message}
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* =====================================
              IMAGES
          ====================================== */}

          <section className="rounded-xl bg-base-100 p-5 shadow-sm md:p-6">

            <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">

              <div>
                <h2 className="text-lg font-semibold text-base-content">
                  Product Images
                </h2>

                <p className="text-sm text-base-content/60">
                  Upload one or more product images
                </p>
              </div>
            </div>

            <Controller
              name="images"
              control={control}
              rules={{
                validate: (images) =>
                  images.length > 0 || "Upload at least one product image.",
              }}
              render={({ field }) => (
                <ImageUpload
                  images={field.value ?? []}
                  onChange={field.onChange}
                  onUploadingChange={setIsUploadingImages}
                  multiple
                  disabled={isSubmitting}
                />
              )}
            />
            {errors.images?.message && (
              <p className="mt-1 text-sm text-error" role="alert">
                {errors.images.message}
              </p>
            )}
          </section>

          {/* =====================================
              COLORS
          ====================================== */}

          <section className="rounded-xl bg-base-100 p-5 shadow-sm md:p-6">

            <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">

              <div>
                <h2 className="text-lg font-semibold text-base-content">
                  Product Colors
                </h2>

                <p className="text-sm text-base-content/60">
                  Add available colors
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  appendColor({
                    name: "",
                    className: "",
                  })
                }
                className="rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-content hover:bg-primary/90"
              >
                + Add Color
              </button>
            </div>

            <div className="space-y-4">

              {colorFields.map((field, index) => (
                <div
                  key={field.id}
                  className="grid gap-4 rounded-lg border border-base-300 p-4 md:grid-cols-[1fr_1fr_auto]"
                >

                  {/* NAME */}

                  <div>
                    <label className="mb-1.5 block text-sm font-medium">
                      Color Name
                    </label>

                    <input
                      {...register(
                        `colors.${index}.name`,
                        {
                          validate: (value) =>
                            !value.trim() ||
                            value.trim().length >= 2 ||
                            "Color name must be at least 2 characters",
                        }
                      )}
                      placeholder="Matte Black"
                      className="w-full rounded-lg border border-base-300 px-4 py-2.5 outline-none focus:border-primary"
                    />

                    {errors.colors?.[index]?.name && (
                      <p className="mt-1 text-sm text-error">
                        {
                          errors.colors[index]?.name
                            ?.message
                        }
                      </p>
                    )}
                  </div>

                  {/* CLASS */}

                  <div>
                    <label className="mb-1.5 block text-sm font-medium">
                      Tailwind Class
                    </label>

                    <input
                      {...register(
                        `colors.${index}.className`
                      )}
                      placeholder="bg-black"
                      className="w-full rounded-lg border border-base-300 px-4 py-2.5 outline-none focus:border-primary"
                    />
                  </div>

                  {/* REMOVE */}

                  <div className="flex items-end">
                    <button
                      type="button"
                      onClick={() =>
                        removeColor(index)
                      }
                      disabled={
                        colorFields.length === 1
                      }
                      className="w-full rounded-lg border border-error/30 px-4 py-2.5 text-sm font-medium text-error hover:bg-error/10 disabled:cursor-not-allowed disabled:opacity-40 md:w-auto"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* =====================================
              FEATURES
          ====================================== */}

          <section className="rounded-xl bg-base-100 p-5 shadow-sm md:p-6">

            <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">

              <div>
                <h2 className="text-lg font-semibold text-base-content">
                  Product Features
                </h2>

                <p className="text-sm text-base-content/60">
                  Add product features
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  appendFeature({
                    title: "",
                  })
                }
                className="rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-content hover:bg-primary/90"
              >
                + Add Feature
              </button>
            </div>

            <div className="space-y-4">

              {featureFields.map((field, index) => (
                <div
                  key={field.id}
                  className="flex flex-col gap-3 sm:flex-row"
                >

                  <div className="flex-1">
                    <input
                      {...register(
                        `features.${index}.title`,
                        {
                          validate: (value) =>
                            !value.trim() ||
                            (value.trim().length >= 3 && value.trim().length <= 200) ||
                            "Features must be between 3 and 200 characters",
                        }
                      )}
                      placeholder="Up to 40 hours of battery life"
                      className="w-full rounded-lg border border-base-300 px-4 py-2.5 outline-none focus:border-primary"
                    />

                    {errors.features?.[index]?.title && (
                      <p className="mt-1 text-sm text-error">
                        {
                          errors.features[index]?.title
                            ?.message
                        }
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      removeFeature(index)
                    }
                    disabled={
                      featureFields.length === 1
                    }
                    className="rounded-lg border border-error/30 px-4 py-2.5 text-sm font-medium text-error hover:bg-error/10 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* =====================================
              DESCRIPTION
          ====================================== */}

          <section className="rounded-xl bg-base-100 p-5 shadow-sm md:p-6">

            <h2 className="mb-5 text-lg font-semibold text-base-content">
              Product Description
            </h2>

            <textarea
              {...register("description", {
                required:
                  "Description is required",

                minLength: {
                  value: 20,
                  message:
                    "Description must be at least 20 characters",
                },

                maxLength: {
                  value: 5000,
                  message:
                    "Description cannot exceed 5000 characters",
                },
              })}
              rows={7}
              placeholder="Write detailed product description..."
              className="w-full resize-none rounded-lg border border-base-300 px-4 py-3 outline-none focus:border-primary"
            />

            {errors.description && (
              <p className="mt-1 text-sm text-error">
                {errors.description.message}
              </p>
            )}
          </section>

          {/* =====================================
              ACTION BUTTONS
          ====================================== */}

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">

            {/* RESET */}

            <button
              type="button"
              onClick={() => reset()}
              disabled={isSubmitting || isUploadingImages}
              className="rounded-lg border border-base-300 bg-base-100 px-6 py-3 font-medium text-base-content transition hover:bg-base-200 disabled:opacity-50"
            >
              Reset
            </button>

            {/* SUBMIT */}

            <button
              type="submit"
              disabled={
                isSubmitting || isUploadingImages || !isValid
              }
              className="rounded-lg bg-primary px-7 py-3 font-medium text-primary-content transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isUploadingImages
                ? "Uploading Images..."
                : isSubmitting
                ? editId ? "Updating Product..." : "Adding Product..."
                : editId ? "Save Changes" : "Add Product"}
            </button>
          </div>
        </form>
        )}
      </div>
    </div>
  );
};

export default AddProductsPage;