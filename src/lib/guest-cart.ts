import axiosInstance from "@/Hooks/axiosInstance";
import { notifyCartUpdated } from "@/lib/cart-events";

const STORAGE_KEY = "clickmart:guest-cart:v1";
const MAX_GUEST_CART_ITEMS = 50;

export interface GuestCartLine {
  productId: string;
  quantity: number;
  color: string | null;
  productSnapshot?: GuestCartProduct;
}

export interface GuestCartProduct {
  id: string;
  title: string;
  price: number;
  originalPrice: number | null;
  sku: string;
  storeId: string | null;
  stock: number;
  images: { url: string }[];
}

function isGuestCartProduct(value: unknown): value is GuestCartProduct {
  if (typeof value !== "object" || value === null) return false;
  const product = value as Record<string, unknown>;
  return (
    typeof product.id === "string" &&
    typeof product.title === "string" &&
    typeof product.price === "number" &&
    (product.originalPrice === null || typeof product.originalPrice === "number") &&
    typeof product.sku === "string" &&
    (product.storeId === null || typeof product.storeId === "string") &&
    typeof product.stock === "number" &&
    Array.isArray(product.images) &&
    product.images.every(
      (image) =>
        typeof image === "object" &&
        image !== null &&
        "url" in image &&
        typeof image.url === "string",
    )
  );
}

export function readGuestCart(): GuestCartLine[] {
  if (typeof window === "undefined") return [];
  const stored = window.localStorage.getItem(STORAGE_KEY);
  if (!stored) return [];

  const value: unknown = JSON.parse(stored);
  if (!Array.isArray(value)) {
    throw new Error("Saved guest cart has an invalid format.");
  }

  return value.map((item): GuestCartLine => {
    if (
      typeof item !== "object" ||
      item === null ||
      !("productId" in item) ||
      typeof item.productId !== "string" ||
      !item.productId ||
      !("quantity" in item) ||
      typeof item.quantity !== "number" ||
      !Number.isSafeInteger(item.quantity) ||
      item.quantity < 1 ||
      ("color" in item &&
        item.color !== null &&
        item.color !== undefined &&
        typeof item.color !== "string")
    ) {
      throw new Error("Saved guest cart contains an invalid item.");
    }

    return {
      productId: item.productId,
      quantity: item.quantity,
      color: "color" in item && typeof item.color === "string" ? item.color : null,
      productSnapshot:
        "productSnapshot" in item &&
        isGuestCartProduct(item.productSnapshot) &&
        item.productSnapshot.id === item.productId
          ? item.productSnapshot
          : undefined,
    };
  });
}

function saveGuestCart(items: GuestCartLine[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  notifyCartUpdated();
}

export function addGuestCartItem(
  productId: string,
  quantity: number,
  color: string | null,
  stock: number,
  productSnapshot?: GuestCartProduct,
): void {
  if (!productId || !Number.isSafeInteger(quantity) || quantity < 1) {
    throw new Error("A product and positive quantity are required.");
  }
  if (productSnapshot && productSnapshot.id !== productId) {
    throw new Error("Product details do not match the cart item.");
  }
  const items = readGuestCart();
  const existing = items.find((item) => item.productId === productId);
  const updatedQuantity = (existing?.quantity ?? 0) + quantity;
  if (updatedQuantity > stock) {
    throw new Error("Requested quantity exceeds available stock.");
  }
  if (!existing && items.length >= MAX_GUEST_CART_ITEMS) {
    throw new Error("Your device cart has reached its item limit.");
  }

  saveGuestCart(
    existing
      ? items.map((item) =>
          item.productId === productId
            ? {
                ...item,
                quantity: updatedQuantity,
                color,
                productSnapshot: productSnapshot ?? item.productSnapshot,
              }
            : item,
        )
        : [
            ...items,
            {
              productId,
              quantity,
              color,
              productSnapshot,
            },
          ],
  );
}

export function updateGuestCartItem(
  productId: string,
  quantity: number,
  stock: number,
): void {
  if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > stock) {
    throw new Error("Requested quantity exceeds available stock.");
  }
  const items = readGuestCart();
  if (!items.some((item) => item.productId === productId)) {
    throw new Error("The product is no longer in your device cart.");
  }
  saveGuestCart(
    items.map((item) =>
      item.productId === productId ? { ...item, quantity } : item,
    ),
  );
}

export function removeGuestCartItem(productId: string): void {
  const items = readGuestCart();
  saveGuestCart(items.filter((item) => item.productId !== productId));
}

export function clearGuestCart(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(STORAGE_KEY);
  notifyCartUpdated();
}

export function getGuestCartCount(): number {
  return readGuestCart().reduce((total, item) => total + item.quantity, 0);
}

export async function addAuthenticatedCartItem(
  productId: string,
  quantity: number,
  color: string | null,
): Promise<void> {
  const deviceItem = readGuestCart().find((item) => item.productId === productId);
  let accountItemExists = false;

  if (deviceItem) {
    const accountResponse = await axiosInstance.get<{
      success: boolean;
      message?: string;
      data?: {
        items?: { product?: { id: string } }[];
      };
    }>("/cart");
    const accountItems = accountResponse.data.data?.items;
    if (!accountResponse.data.success || !Array.isArray(accountItems)) {
      throw new Error(accountResponse.data.message || "Unable to load account cart.");
    }
    accountItemExists = accountItems.some(
      (item) => item.product?.id === productId,
    );
  }

  if (!accountItemExists) {
    const response = await axiosInstance.post("/cart", {
      productId,
      quantity: deviceItem?.quantity ?? quantity,
      color: color ?? deviceItem?.color ?? null,
    });

    if (!response.data?.success) {
      throw new Error(response.data?.message || "Unable to add product to cart.");
    }
  }

  if (deviceItem) {
    // The device and account entries represent one product, not two quantities.
    removeGuestCartItem(productId);
  } else {
    notifyCartUpdated();
  }
}

export async function fetchGuestCartProducts(
  items: GuestCartLine[],
): Promise<GuestCartProduct[]> {
  if (items.length === 0) return [];
  const productsById = new Map<string, GuestCartProduct>();
  const params = new URLSearchParams();
  items.forEach((item) => params.append("guestProductId", item.productId));

  try {
    const response = await axiosInstance.get<{
      success: boolean;
      data?: { products: unknown[] };
    }>(`/cart?${params.toString()}`);
    const products = response.data.data?.products;
    if (response.data.success && Array.isArray(products)) {
      for (const product of products) {
        if (isGuestCartProduct(product)) productsById.set(product.id, product);
      }
    }
  } catch {
    // Product snapshots and individual product lookups keep device carts usable
    // when the guest-cart endpoint is unavailable or requires authentication.
  }

  const missingItems = items.filter((item) => !productsById.has(item.productId));
  for (const item of missingItems) {
    if (item.productSnapshot) {
      productsById.set(item.productId, item.productSnapshot);
    }
  }

  const itemsWithoutSnapshots = missingItems.filter(
    (item) => !item.productSnapshot,
  );
  const fallbackResults = await Promise.allSettled(
    itemsWithoutSnapshots.map(async (item) => {
      const response = await axiosInstance.get<{
        success: boolean;
        data?: unknown;
      }>(`/products/${encodeURIComponent(item.productId)}`);
      const product = response.data.data;
      if (!response.data.success || !isGuestCartProduct(product)) return null;
      return product;
    }),
  );
  for (let index = 0; index < fallbackResults.length; index += 1) {
    const result = fallbackResults[index];
    if (result.status === "fulfilled" && result.value) {
      productsById.set(itemsWithoutSnapshots[index].productId, result.value);
    }
  }

  cacheGuestCartProducts(
    items.map((item) => productsById.get(item.productId)).filter(
      (product): product is GuestCartProduct => Boolean(product),
    ),
  );

  return [...productsById.values()];
}

function cacheGuestCartProducts(products: GuestCartProduct[]): void {
  if (typeof window === "undefined" || products.length === 0) return;
  const productMap = new Map(products.map((product) => [product.id, product]));
  const items = readGuestCart();
  const updatedItems = items.map((item) => ({
    ...item,
    productSnapshot: productMap.get(item.productId) ?? item.productSnapshot,
  }));
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedItems));
}
