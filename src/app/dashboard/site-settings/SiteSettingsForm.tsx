"use client";

import ImageUpload from "@/components/UI/ImageUpload";
import axiosInstance from "@/Hooks/axiosInstance";
import { useSiteSettings } from "@/Provider/SiteSettingsProvider";
import type { ProductImageUploadValue } from "@/components/UI/ImageUpload";
import type { SiteSettingsValues } from "@/types/site-settings";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { FormEvent } from "react";
import { toast } from "react-hot-toast";

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data?: T;
}

interface Props {
  initialSettings: SiteSettingsValues;
}

const imageValue = (url: string | null): ProductImageUploadValue[] =>
  url ? [{ url }] : [];

export default function SiteSettingsForm({ initialSettings }: Props) {
  const router = useRouter();
  const { setSettings } = useSiteSettings();
  const [settings, setFormSettings] = useState(initialSettings);
  const [saving, setSaving] = useState(false);
  const [logoUploading, setLogoUploading] = useState(false);
  const [bannerUploading, setBannerUploading] = useState(false);

  const update = <Key extends keyof SiteSettingsValues>(
    key: Key,
    value: SiteSettingsValues[Key],
  ) => setFormSettings((current) => ({ ...current, [key]: value }));

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving || logoUploading || bannerUploading) return;
    setSaving(true);
    try {
      const response =
        await axiosInstance.put<ApiResponse<SiteSettingsValues>>(
          "/admin/site-settings",
          settings,
        );
      if (!response.data.success || !response.data.data) {
        throw new Error(response.data.message || "Settings could not be saved.");
      }
      setFormSettings(response.data.data);
      setSettings(response.data.data);
      toast.success("Website settings saved.");
      router.refresh();
    } catch (error) {
      console.error("Failed to save website settings:", error);
      toast.error("Website settings could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  const textField = (
    key: keyof SiteSettingsValues,
    label: string,
    options: { type?: string; maxLength?: number; required?: boolean } = {},
  ) => (
    <label className="form-control">
      <span className="label-text mb-1 font-medium text-base-content">
        {label}
      </span>
      <input
        type={options.type || "text"}
        value={settings[key] ?? ""}
        maxLength={options.maxLength}
        required={options.required}
        onChange={(event) => update(key, event.target.value)}
        className="input input-bordered w-full border-base-300 bg-base-100 text-base-content"
      />
    </label>
  );

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6 rounded-2xl border border-base-300 bg-base-100 p-5 shadow-sm sm:p-8"
    >
      <div className="grid gap-5 sm:grid-cols-2">
        {textField("siteName", "Website name", { maxLength: 80, required: true })}
        {textField("tagline", "Tagline", { maxLength: 180 })}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <fieldset className="space-y-3">
          <legend className="mb-2 font-semibold">Website logo</legend>
          <ImageUpload
            images={imageValue(settings.siteLogo)}
            multiple={false}
            disabled={saving}
            onUploadingChange={setLogoUploading}
            onChange={(images) => update("siteLogo", images[0]?.url ?? null)}
          />
        </fieldset>
        <fieldset className="space-y-3">
          <legend className="mb-2 font-semibold">Hero banner image</legend>
          <ImageUpload
            images={imageValue(settings.heroBannerUrl)}
            multiple={false}
            disabled={saving}
            onUploadingChange={setBannerUploading}
            onChange={(images) =>
              update("heroBannerUrl", images[0]?.url ?? null)
            }
          />
        </fieldset>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        {textField("heroTitle", "Hero title", { maxLength: 160 })}
        {textField("heroSubtitle", "Hero subtitle", { maxLength: 500 })}
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        {textField("contactPhone", "Contact phone", { type: "tel", maxLength: 40 })}
        {textField("contactEmail", "Contact email", {
          type: "email",
          maxLength: 254,
        })}
        {textField("address", "Business address", { maxLength: 500 })}
        {textField("facebookUrl", "Facebook page URL", {
          type: "url",
          maxLength: 2048,
        })}
        {textField("whatsappNumber", "WhatsApp number", {
          type: "tel",
          maxLength: 40,
        })}
      </div>

      <div className="flex justify-end border-t border-base-300 pt-5">
        <button
          type="submit"
          className="btn btn-primary min-w-40"
          disabled={saving || logoUploading || bannerUploading}
        >
          {saving ? (
            <span className="loading loading-spinner loading-sm" />
          ) : null}
          Save website settings
        </button>
      </div>
    </form>
  );
}
