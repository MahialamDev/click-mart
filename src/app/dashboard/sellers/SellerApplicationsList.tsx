"use client";

import { isAxiosError } from "axios";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { toast } from "react-hot-toast";
import axiosInstance from "@/Hooks/axiosInstance";
import type { StoreApplication, StoreStatus } from "@/types/store";

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data?: T;
}

interface SellerApplicationsListProps {
  applications: StoreApplication[];
}

const statuses: StoreStatus[] = [
  "PENDING",
  "APPROVED",
  "REJECTED",
  "SUSPENDED",
];

const statusClass: Record<StoreStatus, string> = {
  PENDING: "badge-warning",
  APPROVED: "badge-success",
  REJECTED: "badge-error",
  SUSPENDED: "badge-error",
};

const SellerApplicationsList = ({
  applications: initialApplications,
}: SellerApplicationsListProps) => {
  const [applications, setApplications] = useState(initialApplications);
  const [statusFilter, setStatusFilter] = useState<StoreStatus | "ALL">(
    "PENDING",
  );
  const [busyStoreId, setBusyStoreId] = useState<string | null>(null);

  const updateStatus = async (
    storeId: string,
    status: Exclude<StoreStatus, "PENDING">,
  ) => {
    if (busyStoreId) return;
    setBusyStoreId(storeId);

    try {
      const response = await axiosInstance.patch<
        ApiResponse<{ id: string; status: StoreStatus }>
      >(`/admin/stores/${storeId}/status`, { status });
      const updatedStore = response.data.data;
      if (!response.data.success || !updatedStore) {
        throw new Error(response.data.message || "Unable to update store status.");
      }

      setApplications((current) =>
        current.map((application) =>
          application.id === storeId
            ? { ...application, status: updatedStore.status }
            : application,
        ),
      );
      toast.success(`Store ${status.toLowerCase()}.`);
    } catch (error) {
      console.error("Failed to update seller application status:", error);
      const message = isAxiosError<ApiResponse<unknown>>(error)
        ? error.response?.data?.message
        : error instanceof Error
          ? error.message
          : undefined;
      toast.error(message || "Unable to update store status.");
    } finally {
      setBusyStoreId(null);
    }
  };

  const visibleApplications =
    statusFilter === "ALL"
      ? applications
      : applications.filter((application) => application.status === statusFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter applications by status">
        <button
          type="button"
          className={`btn btn-sm ${statusFilter === "ALL" ? "btn-primary" : "btn-outline border-base-300"}`}
          onClick={() => setStatusFilter("ALL")}
        >
          All ({applications.length})
        </button>
        {statuses.map((status) => (
          <button
            key={status}
            type="button"
            className={`btn btn-sm ${statusFilter === status ? "btn-primary" : "btn-outline border-base-300"}`}
            onClick={() => setStatusFilter(status)}
          >
            {status.charAt(0) + status.slice(1).toLowerCase()} (
            {applications.filter((application) => application.status === status).length})
          </button>
        ))}
      </div>

      {visibleApplications.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-base-300 bg-base-100 px-6 py-16 text-center">
          <h2 className="text-lg font-bold text-base-content">
            No {statusFilter === "ALL" ? "" : `${statusFilter.toLowerCase()} `}applications
          </h2>
          <p className="mt-2 text-sm text-base-content/60">
            Seller applications will appear here.
          </p>
        </div>
      ) : (
        <div className="grid gap-5">
          {visibleApplications.map((application) => {
            const isBusy = busyStoreId === application.id;
            return (
              <article
                key={application.id}
                className="rounded-2xl border border-base-300 bg-base-100 p-5 shadow-sm sm:p-6"
              >
                <div className="flex flex-col gap-5 sm:flex-row">
                  <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-base-300 bg-base-200 text-2xl font-bold text-base-content">
                    {application.logo ? (
                      <Image
                        src={application.logo}
                        alt={`${application.name} logo`}
                        fill
                        sizes="80px"
                        className="object-cover"
                      />
                    ) : (
                      application.name.charAt(0).toUpperCase()
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h2 className="text-xl font-bold text-base-content">
                          {application.name}
                        </h2>
                        <p className="text-sm text-base-content/60">
                          /store/{application.slug}
                        </p>
                      </div>
                      <span className={`badge ${statusClass[application.status]}`}>
                        {application.status}
                      </span>
                    </div>

                    {application.description && (
                      <p className="text-sm text-base-content/80">
                        {application.description}
                      </p>
                    )}

                    <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                      <div>
                        <dt className="inline text-base-content/60">Owner: </dt>
                        <dd className="inline font-medium text-base-content">
                          {application.owner?.name || "Name not provided"}
                        </dd>
                      </div>
                      <div>
                        <dt className="inline text-base-content/60">Email: </dt>
                        <dd className="inline font-medium text-base-content">
                          {application.owner?.email || "Unavailable"}
                        </dd>
                      </div>
                      <div>
                        <dt className="inline text-base-content/60">Phone: </dt>
                        <dd className="inline font-medium text-base-content">
                          {application.phone || application.owner?.phone || "Not provided"}
                        </dd>
                      </div>
                      <div>
                        <dt className="inline text-base-content/60">Products: </dt>
                        <dd className="inline font-medium text-base-content">
                          {application.productCount ?? 0}
                        </dd>
                      </div>
                    </dl>

                    {application.address && (
                      <p className="text-sm text-base-content/70">
                        <span className="font-semibold">Address:</span>{" "}
                        {application.address}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {application.status !== "APPROVED" && (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={isBusy}
                          onClick={() => updateStatus(application.id, "APPROVED")}
                        >
                          {isBusy ? <span className="loading loading-spinner loading-xs" /> : null}
                          Approve
                        </button>
                      )}
                      {(application.status === "PENDING" ||
                        application.status === "APPROVED") && (
                        <button
                          type="button"
                          className="btn btn-outline btn-error btn-sm"
                          disabled={isBusy}
                          onClick={() => updateStatus(application.id, "REJECTED")}
                        >
                          Reject
                        </button>
                      )}
                      {application.status === "APPROVED" && (
                        <button
                          type="button"
                          className="btn btn-error btn-sm"
                          disabled={isBusy}
                          onClick={() => updateStatus(application.id, "SUSPENDED")}
                        >
                          Suspend
                        </button>
                      )}
                      {application.status === "APPROVED" && (
                        <Link
                          href={`/store/${application.slug}`}
                          className="btn btn-ghost btn-sm"
                        >
                          View Storefront
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default SellerApplicationsList;
