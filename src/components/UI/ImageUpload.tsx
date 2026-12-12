"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import type { ChangeEvent } from "react";

export interface ProductImageUploadValue {
  url: string;
  alt?: string;
}

interface ImageUploadProps {
  images: ProductImageUploadValue[];
  onChange: (images: ProductImageUploadValue[]) => void;
  onUploadingChange: (isUploading: boolean) => void;
  multiple?: boolean;
  disabled?: boolean;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const uploadImage = async (
  file: File,
  cloudName: string,
  uploadPreset: string,
): Promise<ProductImageUploadValue> => {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", uploadPreset);
  formData.append("folder", "click_mart_products");

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    {
      method: "POST",
      body: formData,
    },
  );

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const cloudinaryMessage =
      isRecord(payload) &&
      isRecord(payload.error) &&
      typeof payload.error.message === "string"
        ? payload.error.message
        : undefined;
    throw new Error(
      cloudinaryMessage || `Image upload failed (${response.status}).`,
    );
  }

  if (
    !isRecord(payload) ||
    typeof payload.secure_url !== "string" ||
    !payload.secure_url
  ) {
    throw new Error("Cloudinary did not return a secure image URL.");
  }

  return {
    url: payload.secure_url,
    alt: file.name.replace(/\.[^.]+$/, ""),
  };
};

const ImageUpload = ({
  images,
  onChange,
  onUploadingChange,
  multiple = true,
  disabled = false,
}: ImageUploadProps) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleFilesChange = async (
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const files = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";

    if (files.length === 0) return;

    const invalidType = files.find((file) => !file.type.startsWith("image/"));
    if (invalidType) {
      setErrorMessage(`${invalidType.name} is not a supported image file.`);
      return;
    }

    const oversizedFile = files.find((file) => file.size > 5 * 1024 * 1024);
    if (oversizedFile) {
      setErrorMessage(`${oversizedFile.name} exceeds the 5MB size limit.`);
      return;
    }

    const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
    const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;
    if (!cloudName || !uploadPreset) {
      setErrorMessage("Cloudinary image uploads are not configured.");
      return;
    }

    setErrorMessage(null);
    setIsUploading(true);
    onUploadingChange(true);

    try {
      const results = await Promise.allSettled(
        files.map((file) => uploadImage(file, cloudName, uploadPreset)),
      );
      const uploadedImages = results.flatMap((result) =>
        result.status === "fulfilled" ? [result.value] : [],
      );
      const failedUploads = results.filter(
        (result) => result.status === "rejected",
      );

      if (uploadedImages.length > 0) {
        onChange(
          multiple
            ? [...images, ...uploadedImages]
            : uploadedImages.slice(-1),
        );
      }

      if (failedUploads.length > 0) {
        const firstFailure = failedUploads[0];
        const reason =
          firstFailure?.status === "rejected" &&
          firstFailure.reason instanceof Error
            ? firstFailure.reason.message
            : "Please try again.";
        setErrorMessage(
          failedUploads.length === 1
            ? reason
            : `${uploadedImages.length} uploaded; ${failedUploads.length} failed. ${reason}`,
        );
      }
    } finally {
      setIsUploading(false);
      onUploadingChange(false);
    }
  };

  const updateAltText = (index: number, alt: string) => {
    onChange(
      images.map((image, imageIndex) =>
        imageIndex === index ? { ...image, alt } : image,
      ),
    );
  };

  const removeImage = (index: number) => {
    onChange(images.filter((_, imageIndex) => imageIndex !== index));
  };

  const isDisabled = disabled || isUploading;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-lg border border-base-300 bg-base-200 p-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-base-content/70">
          Select image files up to 5MB each.
        </p>
        <button
          type="button"
          className="btn btn-primary shrink-0"
          disabled={isDisabled}
          aria-label="Choose image files to upload"
          aria-busy={isUploading}
          onClick={() => fileInputRef.current?.click()}
        >
          Select Images
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple={multiple}
          className="sr-only"
          disabled={isDisabled}
          onChange={(event) => void handleFilesChange(event)}
        />
      </div>

      {isUploading && (
        <div className="flex items-center gap-2 text-sm text-base-content/70" role="status">
          <span className="loading loading-spinner loading-sm text-primary" />
          Uploading images...
        </div>
      )}

      {errorMessage && (
        <p className="text-sm text-error" role="alert">
          {errorMessage}
        </p>
      )}

      {images.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {images.map((image, index) => (
            <div
              key={`${image.url}-${index}`}
              className="space-y-3 rounded-lg border border-base-300 bg-base-100 p-3"
            >
              <div className="relative aspect-video overflow-hidden rounded-md bg-base-200">
                <Image
                  src={image.url}
                  alt={image.alt || "Uploaded product image"}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  className="object-cover"
                />
                <button
                  type="button"
                  aria-label={`Remove ${image.alt || "uploaded image"}`}
                  title="Remove image"
                  className="btn btn-circle btn-xs btn-error absolute right-2 top-2"
                  disabled={isDisabled}
                  onClick={() => removeImage(index)}
                >
                  ×
                </button>
              </div>

              <label className="form-control w-full">
                <span className="label-text mb-1 text-sm text-base-content">
                  Alt Text
                </span>
                <input
                  type="text"
                  value={image.alt ?? ""}
                  placeholder="Describe the product image"
                  className="input input-bordered w-full border-base-300 bg-base-100 text-base-content"
                  disabled={isDisabled}
                  onChange={(event) =>
                    updateAltText(index, event.target.value)
                  }
                />
              </label>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ImageUpload;
