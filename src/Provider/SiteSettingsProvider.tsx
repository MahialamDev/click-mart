"use client";

import axiosInstance from "@/Hooks/axiosInstance";
import {
  defaultSiteSettings,
  type SiteSettingsValues,
} from "@/types/site-settings";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { toast } from "react-hot-toast";

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data?: T;
}

interface SiteSettingsContextValue {
  settings: SiteSettingsValues;
  setSettings: (settings: SiteSettingsValues) => void;
}

const SiteSettingsContext = createContext<SiteSettingsContextValue | null>(null);

export default function SiteSettingsProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [settings, setSettings] =
    useState<SiteSettingsValues>(defaultSiteSettings);

  useEffect(() => {
    let active = true;
    void axiosInstance
      .get<ApiResponse<SiteSettingsValues>>("/site-settings")
      .then(({ data }) => {
        if (!data.success || !data.data) {
          throw new Error(data.message || "Site settings could not be loaded.");
        }
        if (active) setSettings(data.data);
      })
      .catch((error: unknown) => {
        if (!active) return;
        console.error("Failed to load site settings:", error);
        toast.error("Website customization could not be loaded.");
      });

    return () => {
      active = false;
    };
  }, []);

  const value = useMemo(
    () => ({ settings, setSettings }),
    [settings],
  );
  return (
    <SiteSettingsContext.Provider value={value}>
      {children}
    </SiteSettingsContext.Provider>
  );
}

export function useSiteSettings() {
  const context = useContext(SiteSettingsContext);
  if (!context) {
    throw new Error("useSiteSettings must be used within SiteSettingsProvider.");
  }
  return context;
}
