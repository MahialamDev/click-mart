"use client";

import { isAxiosError } from "axios";
import ImageUpload, {
  type ProductImageUploadValue,
} from "@/components/UI/ImageUpload";
import axiosInstance from "@/Hooks/axiosInstance";
import type { StoreApplication } from "@/types/store";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
import type { FormEvent } from "react";
import { toast } from "react-hot-toast";

interface SellerApplicationFormProps {
  initialApplication: StoreApplication | null;
  canApply: boolean;
}

interface ApplicationResponse {
  success: boolean;
  message: string;
  data?: StoreApplication;
}

const slugify = (value: string): string =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const statusDetails = {
  PENDING: {
    title: "Pending Review",
    description:
      "Your application is with our admin team. We will update its status after review.",
    badge: "badge-warning",
  },
  APPROVED: {
    title: "Approved",
    description: "Your store is approved and visible to customers.",
    badge: "badge-success",
  },
  REJECTED: {
    title: "Rejected",
    description:
      "This application was not approved. Please contact support if you need more information.",
    badge: "badge-error",
  },
  SUSPENDED: {
    title: "Suspended",
    description:
      "This store is currently suspended. Please contact support for assistance.",
    badge: "badge-error",
  },
} as const;

const SellerApplicationForm = ({
  initialApplication,
  canApply,
}: SellerApplicationFormProps) => {
  const router = useRouter();
  const [application, setApplication] = useState(initialApplication);
  const [storeName, setStoreName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [logo, setLogo] = useState<ProductImageUploadValue[]>([]);
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [description, setDescription] = useState("");
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isUploadingLogo || isSubmitting) return;

    setIsSubmitting(true);
    setErrorMessage("");
    try {
      const response = await axiosInstance.post<ApplicationResponse>(
        "/stores/apply",
        {
          name: storeName.trim(),
          slug: slug.trim(),
          logo: logo[0]?.url,
          phone: phone.trim(),
          address: address.trim(),
          description: description.trim(),
        },
      );

      if (!response.data.success || !response.data.data) {
        throw new Error(response.data.message || "Unable to submit application.");
      }

      setApplication(response.data.data);
      toast.success("Seller application submitted.");
      router.refresh();
    } catch (error) {
      console.error("Seller application failed:", error);
      const message = isAxiosError<ApplicationResponse>(error)
        ? error.response?.data?.message
        : error instanceof Error
          ? error.message
          : undefined;
      setErrorMessage(message || "Unable to submit your application.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (application) {
    const status = statusDetails[application.status];
    return (
      <section className="space-y-5 rounded-2xl border border-base-300 bg-base-100 p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-base-content">
              {application.name}
            </h2>
            <p className="mt-1 text-sm text-base-content/60">
              clickmart.com/store/{application.slug}
            </p>
          </div>
          <span className={`badge ${status.badge} badge-lg`}>{status.title}</span>
        </div>
        <p className="text-sm text-base-content/70">{status.description}</p>
        <div className="flex flex-wrap gap-3">
          {application.status === "APPROVED" && (
            <>
              <Link href="/dashboard/products" className="btn btn-primary">
                Go to Seller Dashboard
              </Link>
              <Link
                href={`/store/${application.slug}`}
                className="btn btn-outline border-base-300"
              >
                View Storefront
              </Link>
            </>
          )}
          {application.status === "PENDING" && (
            <button
              type="button"
              className="btn btn-outline border-base-300"
              onClick={() => router.refresh()}
            >
              Refresh Status
            </button>
          )}
        </div>
      </section>
    );
  }

  if (!canApply) {
    return (
      <section className="rounded-2xl border border-base-300 bg-base-100 p-6 text-center shadow-sm sm:p-8">
        <h2 className="text-xl font-bold text-base-content">
          Seller applications are for customer accounts
        </h2>
        <p className="mt-2 text-sm text-base-content/70">
          Your current account cannot submit a seller application.
        </p>
        <Link href="/dashboard" className="btn btn-primary mt-5">
          Go to Dashboard
        </Link>
      </section>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6 rounded-2xl border border-base-300 bg-base-100 p-6 shadow-sm sm:p-8"
    >
      <div>
        <h2 className="text-xl font-bold text-base-content">
          Store application
        </h2>
        <p className="mt-1 text-sm text-base-content/60">
          Add your store details. Your store will be public after admin approval.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <label className="form-control">
          <span className="label-text mb-2 font-semibold">Store Name *</span>
          <input
            required
            minLength={2}
            maxLength={80}
            value={storeName}
            onChange={(event) => {
              const value = event.target.value;
              setStoreName(value);
              if (!slugEdited) setSlug(slugify(value));
            }}
            className="input input-bordered w-full border-base-300 bg-base-100 text-base-content"
            placeholder="Your store name"
          />
        </label>

        <label className="form-control">
          <span className="label-text mb-2 font-semibold">Store Slug *</span>
          <input
            required
            minLength={1}
            maxLength={80}
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            value={slug}
            onChange={(event) => {
              setSlugEdited(true);
              setSlug(slugify(event.target.value));
            }}
            className="input input-bordered w-full border-base-300 bg-base-100 text-base-content"
            placeholder="your-store-name"
          />
          <span className="label-text-alt mt-1 text-base-content/60">
            Lowercase letters, numbers, and hyphens only.
          </span>
        </label>

        <label className="form-control">
          <span className="label-text mb-2 font-semibold">Phone *</span>
          <input
            required
            maxLength={32}
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            className="input input-bordered w-full border-base-300 bg-base-100 text-base-content"
            placeholder="Store contact number"
          />
        </label>

        <label className="form-control">
          <span className="label-text mb-2 font-semibold">Address *</span>
          <input
            required
            maxLength={500}
            value={address}
            onChange={(event) => setAddress(event.target.value)}
            className="input input-bordered w-full border-base-300 bg-base-100 text-base-content"
            placeholder="Store address"
          />
        </label>
      </div>

      <div className="space-y-2">
        <h3 className="text-sm font-semibold text-base-content">
          Store Logo <span className="font-normal text-base-content/60">(optional)</span>
        </h3>
        <ImageUpload
          images={logo}
          onChange={setLogo}
          onUploadingChange={setIsUploadingLogo}
          multiple={false}
          disabled={isSubmitting}
        />
      </div>

      <label className="form-control">
        <span className="label-text mb-2 font-semibold">Description *</span>
        <textarea
          required
          maxLength={2000}
          rows={5}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          className="textarea textarea-bordered w-full border-base-300 bg-base-100 text-base-content"
          placeholder="Describe your store and the products you plan to sell."
        />
      </label>

      {errorMessage && (
        <p className="text-sm text-error" role="alert">
          {errorMessage}
        </p>
      )}

      <button
        type="submit"
        className="btn btn-primary w-full sm:w-auto"
        disabled={isSubmitting || isUploadingLogo}
      >
        {isSubmitting ? (
          <>
            <span className="loading loading-spinner loading-sm" />
            Submitting...
          </>
        ) : (
          "Submit Application"
        )}
      </button>
    </form>
  );
};

export default SellerApplicationForm;
