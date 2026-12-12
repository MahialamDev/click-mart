"use client";

import ImageUpload from "@/components/UI/ImageUpload";
import type { ProductImageUploadValue } from "@/components/UI/ImageUpload";
import axiosInstance from "@/Hooks/axiosInstance";
import { useState } from "react";
import type { FormEvent } from "react";
import { toast } from "react-hot-toast";

interface StoreProfile {
  name: string;
  slug: string;
  logo: string | null;
  banner: string | null;
  description: string | null;
  phone: string | null;
  address: string | null;
  status: string;
}

interface Props {
  initialStore: StoreProfile;
}

const imageValue = (url: string | null): ProductImageUploadValue[] =>
  url ? [{ url }] : [];

export default function StoreProfileForm({ initialStore }: Props) {
  const [store, setStore] = useState(initialStore);
  const [saving, setSaving] = useState(false);
  const [logoUploading, setLogoUploading] = useState(false);
  const [bannerUploading, setBannerUploading] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving || logoUploading || bannerUploading) return;
    setSaving(true);
    try {
      const response = await axiosInstance.patch<{
        success: boolean;
        message?: string;
        data?: StoreProfile;
      }>("/stores/profile", store);
      if (!response.data.success || !response.data.data) {
        throw new Error(response.data.message || "Store profile could not be saved.");
      }
      setStore(response.data.data);
      toast.success("Store profile saved.");
    } catch {
      console.error("Failed to save store profile.");
      toast.error("Store profile could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6 rounded-2xl border border-base-300 bg-base-100 p-5 shadow-sm sm:p-8"
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="form-control">
          <span className="label-text mb-1 font-medium">Store name</span>
          <input
            value={store.name}
            readOnly
            className="input input-bordered bg-base-200 text-base-content"
          />
        </label>
        <label className="form-control">
          <span className="label-text mb-1 font-medium">Store URL</span>
          <input
            value={`/store/${store.slug}`}
            readOnly
            className="input input-bordered bg-base-200 text-base-content"
          />
        </label>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <fieldset className="space-y-3">
          <legend className="mb-2 font-semibold">Store logo</legend>
          <ImageUpload
            images={imageValue(store.logo)}
            multiple={false}
            disabled={saving}
            onUploadingChange={setLogoUploading}
            onChange={(images) =>
              setStore((current) => ({ ...current, logo: images[0]?.url ?? null }))
            }
          />
        </fieldset>
        <fieldset className="space-y-3">
          <legend className="mb-2 font-semibold">Store banner</legend>
          <ImageUpload
            images={imageValue(store.banner)}
            multiple={false}
            disabled={saving}
            onUploadingChange={setBannerUploading}
            onChange={(images) =>
              setStore((current) => ({
                ...current,
                banner: images[0]?.url ?? null,
              }))
            }
          />
        </fieldset>
      </div>

      <label className="form-control">
        <span className="label-text mb-1 font-medium">Description</span>
        <textarea
          value={store.description ?? ""}
          maxLength={2000}
          rows={5}
          onChange={(event) =>
            setStore((current) => ({
              ...current,
              description: event.target.value,
            }))
          }
          className="textarea textarea-bordered bg-base-100 text-base-content"
        />
      </label>

      <div className="grid gap-5 sm:grid-cols-2">
        <label className="form-control">
          <span className="label-text mb-1 font-medium">Contact phone</span>
          <input
            type="tel"
            value={store.phone ?? ""}
            maxLength={40}
            onChange={(event) =>
              setStore((current) => ({ ...current, phone: event.target.value }))
            }
            className="input input-bordered bg-base-100 text-base-content"
          />
        </label>
        <label className="form-control">
          <span className="label-text mb-1 font-medium">Business address</span>
          <input
            value={store.address ?? ""}
            maxLength={500}
            onChange={(event) =>
              setStore((current) => ({ ...current, address: event.target.value }))
            }
            className="input input-bordered bg-base-100 text-base-content"
          />
        </label>
      </div>

      <div className="flex justify-end border-t border-base-300 pt-5">
        <button
          type="submit"
          disabled={saving || logoUploading || bannerUploading}
          className="btn btn-primary min-w-36"
        >
          {saving ? <span className="loading loading-spinner loading-sm" /> : null}
          Save store profile
        </button>
      </div>
    </form>
  );
}
