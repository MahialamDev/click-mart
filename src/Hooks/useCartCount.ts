"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import axiosInstance from "@/Hooks/axiosInstance";
import { RootState } from "@/redux/store";
import { CART_UPDATED_EVENT } from "@/lib/cart-events";
import { getGuestCartCount } from "@/lib/guest-cart";

interface CartResponse {
  success: boolean;
  message?: string;
  data?: {
    items?: { quantity: number }[];
  };
}

export function useCartCount(): number {
  const userId = useSelector((state: RootState) => state.auth.user?.id);
  const authLoading = useSelector((state: RootState) => state.auth.loading);
  const [accountCartCount, setAccountCartCount] = useState(0);
  const [guestCartCount, setGuestCartCount] = useState(0);
  const [loadedUserId, setLoadedUserId] = useState<string | null>(null);
  const requestVersion = useRef(0);

  const refreshGuestCartCount = useCallback(() => {
    try {
      setGuestCartCount(getGuestCartCount());
    } catch {
      setGuestCartCount(0);
      console.error("Failed to read saved device cart count.");
    }
  }, []);

  const refreshCartCount = useCallback(async () => {
    if (!userId) return;

    const requestVersionAtStart = ++requestVersion.current;
    try {
      const response = await axiosInstance.get<CartResponse>("/cart");
      const items = response.data.data?.items;
      if (!response.data.success || !Array.isArray(items)) {
        throw new Error(response.data.message || "Invalid cart response.");
      }

      const count = items.reduce((total, item) => {
        if (!Number.isInteger(item.quantity) || item.quantity < 1) {
          throw new Error("Cart response contains an invalid item quantity.");
        }
        return total + item.quantity;
      }, 0);

      if (requestVersionAtStart === requestVersion.current) {
        setAccountCartCount(count);
        setLoadedUserId(userId);
      }
    } catch (error) {
      if (requestVersionAtStart === requestVersion.current) {
        setAccountCartCount(0);
        setLoadedUserId(userId);
        console.error(
          "Failed to refresh cart count:",
          error instanceof Error ? error.message : "Unknown error.",
        );
      }
    }
  }, [userId]);

  useEffect(() => {
    const refresh = () => {
      refreshGuestCartCount();
      if (!authLoading && userId) void refreshCartCount();
    };

    refresh();
    window.addEventListener(CART_UPDATED_EVENT, refresh);
    window.addEventListener("storage", refresh);

    return () => {
      window.removeEventListener(CART_UPDATED_EVENT, refresh);
      window.removeEventListener("storage", refresh);
      requestVersion.current += 1;
    };
  }, [authLoading, refreshCartCount, refreshGuestCartCount, userId]);

  const accountCount =
    !authLoading && userId && loadedUserId === userId ? accountCartCount : 0;
  return guestCartCount + accountCount;
}
