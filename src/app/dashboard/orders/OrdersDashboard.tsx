"use client";

import axiosInstance from "@/Hooks/axiosInstance";
import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { toast } from "react-hot-toast";

type OrderStatus = "PENDING" | "PROCESSING" | "SHIPPED" | "DELIVERED" | "CANCELLED";
type Location = { city_id?: number; zone_id?: number; area_id?: number; city_name?: string; zone_name?: string; area_name?: string };

interface OrderItem {
  id: string;
  quantity: number;
  price: number;
  product: {
    title: string;
    sku: string;
    images: { url: string }[];
  };
}

interface Order {
  id: string;
  status: OrderStatus;
  paymentMethod: "COD" | "ONLINE";
  paymentStatus: "PENDING" | "PAID" | "FAILED";
  subtotal: number;
  deliveryCharge: number;
  discount: number;
  totalAmount: number;
  createdAt: string;
  courierProvider: "STEADFAST" | "PATHAO" | null;
  courierDispatchStatus: "NOT_SENT" | "PROCESSING" | "SENT" | "FAILED";
  courierConsignmentId: string | null;
  courierTrackingCode: string | null;
  customerName: string | null;
  customerEmail: string | null;
  customerPhone: string | null;
  shippingCity: string | null;
  shippingAddress: string | null;
  user: { name: string; email: string } | null;
  store: { name: string } | null;
  address: {
    name: string;
    phone: string;
    city: string;
    fullAddres: string;
  } | null;
  items: OrderItem[];
}

const statuses: OrderStatus[] = [
  "PENDING",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
];

export default function OrdersDashboard() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [statusDrafts, setStatusDrafts] = useState<Record<string, OrderStatus>>({});
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [pathaoOrderId, setPathaoOrderId] = useState<string | null>(null);
  const [cities, setCities] = useState<Location[]>([]);
  const [zones, setZones] = useState<Location[]>([]);
  const [areas, setAreas] = useState<Location[]>([]);
  const [cityId, setCityId] = useState("");
  const [zoneId, setZoneId] = useState("");
  const [areaId, setAreaId] = useState("");
  const [locationsLoading, setLocationsLoading] = useState(false);

  const fetchOrders = useCallback(async () => {
    const response = await axiosInstance.get<{ success: boolean; data?: Order[] }>("/orders");
    if (!response.data.success || !Array.isArray(response.data.data)) {
      throw new Error("Order response was invalid.");
    }
    return response.data.data;
  }, []);

  const applyOrders = useCallback((loadedOrders: Order[]) => {
    setOrders(loadedOrders);
    setStatusDrafts(
      Object.fromEntries(loadedOrders.map((order) => [order.id, order.status])),
    );
  }, []);

  const loadOrders = useCallback(async () => {
    try {
      applyOrders(await fetchOrders());
    } catch {
      console.error("Failed to load dashboard orders.");
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [applyOrders, fetchOrders]);

  useEffect(() => {
    let active = true;
    fetchOrders()
      .then((loadedOrders) => {
        if (active) applyOrders(loadedOrders);
      })
      .catch(() => {
        if (active) {
          console.error("Failed to load dashboard orders.");
          setLoadError(true);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [applyOrders, fetchOrders]);

  const updateStatus = async (order: Order) => {
    const status = statusDrafts[order.id] ?? order.status;
    if (status === order.status) return;
    setBusyOrderId(order.id);
    try {
      const response = await axiosInstance.patch(`/orders/${order.id}`, { status });
      if (!response.data?.success) {
        throw new Error(response.data?.message || "Order status could not be updated.");
      }
      setOrders((current) =>
        current.map((item) => (item.id === order.id ? { ...item, status } : item)),
      );
      toast.success("Order status updated.");
    } catch {
      console.error("Failed to update order status.");
      toast.error("Order status could not be updated.");
    } finally {
      setBusyOrderId(null);
    }
  };

  const sendSteadfast = async (order: Order) => {
    if (!window.confirm(`Send order ${order.id} to Steadfast?`)) return;
    setBusyOrderId(order.id);
    try {
      const response = await axiosInstance.post(`/orders/${order.id}/dispatch`, {
        provider: "STEADFAST",
      });
      if (!response.data?.success) {
        throw new Error(response.data?.message || "Steadfast dispatch failed.");
      }
      toast.success("Order sent to Steadfast.");
      await loadOrders();
    } catch {
      console.error("Failed to dispatch order to Steadfast.");
      toast.error("Steadfast dispatch failed. Check the order and courier settings.");
    } finally {
      setBusyOrderId(null);
    }
  };

  const loadLocations = async (
    type: "cities" | "zones" | "areas",
    parentId?: string,
  ) => {
    const query = new URLSearchParams({ type });
    if (type === "zones" && parentId) query.set("cityId", parentId);
    if (type === "areas" && parentId) query.set("zoneId", parentId);
    const response = await axiosInstance.get<{ success: boolean; data?: Location[] }>(
      `/courier/pathao/locations?${query}`,
    );
    if (!response.data.success || !Array.isArray(response.data.data)) {
      throw new Error("Pathao location response was invalid.");
    }
    return response.data.data;
  };

  const openPathaoModal = async (orderId: string) => {
    setPathaoOrderId(orderId);
    setCityId("");
    setZoneId("");
    setAreaId("");
    setCities([]);
    setZones([]);
    setAreas([]);
    setLocationsLoading(true);
    try {
      setCities(await loadLocations("cities"));
    } catch {
      console.error("Failed to load Pathao cities.");
      toast.error("Pathao cities could not be loaded. Check courier settings.");
      setPathaoOrderId(null);
    } finally {
      setLocationsLoading(false);
    }
  };

  const selectCity = async (value: string) => {
    setCityId(value);
    setZoneId("");
    setAreaId("");
    setZones([]);
    setAreas([]);
    if (!value) return;
    setLocationsLoading(true);
    try {
      setZones(await loadLocations("zones", value));
    } catch {
      console.error("Failed to load Pathao zones.");
      toast.error("Pathao zones could not be loaded.");
    } finally {
      setLocationsLoading(false);
    }
  };

  const selectZone = async (value: string) => {
    setZoneId(value);
    setAreaId("");
    setAreas([]);
    if (!value) return;
    setLocationsLoading(true);
    try {
      setAreas(await loadLocations("areas", value));
    } catch {
      console.error("Failed to load Pathao areas.");
      toast.error("Pathao areas could not be loaded.");
    } finally {
      setLocationsLoading(false);
    }
  };

  const sendPathao = async () => {
    if (!pathaoOrderId || !cityId || !zoneId || !areaId) return;
    const orderId = pathaoOrderId;
    setBusyOrderId(orderId);
    try {
      const response = await axiosInstance.post(`/orders/${orderId}/dispatch`, {
        provider: "PATHAO",
        cityId,
        zoneId,
        areaId,
      });
      if (!response.data?.success) {
        throw new Error(response.data?.message || "Pathao dispatch failed.");
      }
      setPathaoOrderId(null);
      toast.success("Order sent to Pathao.");
      await loadOrders();
    } catch {
      console.error("Failed to dispatch order to Pathao.");
      toast.error("Pathao dispatch failed. Check the order and courier settings.");
    } finally {
      setBusyOrderId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-56 items-center justify-center">
        <span className="loading loading-spinner loading-lg text-primary" role="status" />
      </div>
    );
  }
  if (loadError) {
    return (
      <div role="alert" className="rounded-2xl border border-error/30 bg-base-100 p-8 text-center">
        <p className="mb-4">Orders could not be loaded.</p>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setLoading(true);
            setLoadError(false);
            void loadOrders();
          }}
        >
          Retry
        </button>
      </div>
    );
  }
  if (orders.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-base-300 bg-base-100 p-12 text-center text-base-content/60">
        No orders have been placed yet.
      </div>
    );
  }

  return (
    <>
      <div className="space-y-5">
        {orders.map((order) => {
          const customerName =
            order.customerName ?? order.user?.name ?? order.address?.name ?? "Guest customer";
          const customerEmail = order.customerEmail ?? order.user?.email;
          const customerPhone = order.customerPhone ?? order.address?.phone;
          const shippingCity = order.shippingCity ?? order.address?.city;
          const shippingAddress =
            order.shippingAddress ?? order.address?.fullAddres;
          const canDispatch =
            order.courierDispatchStatus !== "SENT" &&
            order.courierDispatchStatus !== "PROCESSING" &&
            order.status !== "CANCELLED" &&
            order.status !== "DELIVERED";
          return (
            <article
              key={order.id}
              className="space-y-5 rounded-2xl border border-base-300 bg-base-100 p-5 shadow-sm"
            >
              <header className="flex flex-wrap items-start justify-between gap-4 border-b border-base-300 pb-4">
                <div>
                  <p className="font-mono text-xs text-base-content/60">{order.id}</p>
                  <h2 className="mt-1 text-lg font-bold">{customerName}</h2>
                  {customerEmail && (
                    <p className="text-sm text-base-content/60">{customerEmail}</p>
                  )}
                  {customerPhone && (
                    <p className="text-sm text-base-content/60">{customerPhone}</p>
                  )}
                  {order.store && (
                    <p className="mt-1 text-xs text-base-content/60">
                      Store: {order.store.name}
                    </p>
                  )}
                  <p className="mt-2 text-xs text-base-content/60">
                    {new Date(order.createdAt).toLocaleString()}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="badge badge-outline">{order.paymentMethod} · {order.paymentStatus}</span>
                  <span className="badge badge-primary">{order.status}</span>
                </div>
              </header>

              <div className="grid gap-5 lg:grid-cols-[1fr_auto]">
                <div className="space-y-3">
                  {order.items.map((item) => (
                    <div key={item.id} className="flex items-center gap-3">
                      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-base-200">
                        {item.product.images[0]?.url ? (
                          <Image
                            src={item.product.images[0].url}
                            alt={item.product.title}
                            fill
                            sizes="56px"
                            className="object-cover"
                          />
                        ) : null}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">{item.product.title}</p>
                        <p className="text-xs text-base-content/60">
                          SKU {item.product.sku} · Qty {item.quantity}
                        </p>
                      </div>
                      <p className="text-sm font-bold">৳{(item.price * item.quantity).toLocaleString()}</p>
                    </div>
                  ))}
                </div>
                <dl className="min-w-48 space-y-1 text-sm">
                  <div className="flex justify-between gap-4">
                    <dt className="text-base-content/60">Subtotal</dt><dd>৳{order.subtotal.toLocaleString()}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-base-content/60">Delivery</dt><dd>৳{order.deliveryCharge.toLocaleString()}</dd>
                  </div>
                  {order.discount > 0 && (
                    <div className="flex justify-between gap-4">
                      <dt className="text-base-content/60">Discount</dt><dd>-৳{order.discount.toLocaleString()}</dd>
                    </div>
                  )}
                  <div className="flex justify-between gap-4 border-t border-base-300 pt-2 font-bold">
                    <dt>Total</dt><dd>৳{order.totalAmount.toLocaleString()}</dd>
                  </div>
                </dl>
              </div>

              <div className="rounded-xl bg-base-200 p-4 text-sm">
                <p className="font-semibold">
                  {customerName} · {customerPhone ?? 'No phone'}
                </p>
                <p className="mt-1 text-base-content/70">
                  {shippingAddress}, {shippingCity}
                </p>
              </div>

              {order.courierDispatchStatus === "SENT" ? (
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="badge badge-success">
                    Sent to {order.courierProvider}
                  </span>
                  <span className="font-mono">{order.courierTrackingCode}</span>
                </div>
              ) : (
                <div className="flex flex-col gap-3 border-t border-base-300 pt-4 sm:flex-row sm:items-center">
                  <select
                    className="select select-bordered select-sm max-w-48 bg-base-100"
                    value={statusDrafts[order.id] ?? order.status}
                    disabled={busyOrderId === order.id}
                    onChange={(event) =>
                      setStatusDrafts((drafts) => ({
                        ...drafts,
                        [order.id]: event.target.value as OrderStatus,
                      }))
                    }
                  >
                    {statuses.map((status) => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    disabled={
                      busyOrderId === order.id ||
                      (statusDrafts[order.id] ?? order.status) === order.status
                    }
                    onClick={() => void updateStatus(order)}
                  >
                    Update status
                  </button>
                  <div className="flex flex-1 flex-wrap justify-end gap-2">
                    {order.courierDispatchStatus === "FAILED" && (
                      <span className="badge badge-error badge-outline">Last dispatch failed</span>
                    )}
                    {canDispatch && (
                      <>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={busyOrderId === order.id}
                          onClick={() => void sendSteadfast(order)}
                        >
                          Send to Steadfast
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          disabled={busyOrderId === order.id}
                          onClick={() => void openPathaoModal(order.id)}
                        >
                          Send to Pathao
                        </button>
                      </>
                    )}
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>

      {pathaoOrderId && (
        <div className="modal modal-open" role="dialog" aria-modal="true" aria-labelledby="pathao-title">
          <div className="modal-box space-y-4 bg-base-100 text-base-content">
            <h2 id="pathao-title" className="text-lg font-bold">Pathao delivery location</h2>
            <label className="form-control">
              <span className="label-text mb-1">City</span>
              <select
                className="select select-bordered bg-base-100"
                value={cityId}
                disabled={locationsLoading}
                onChange={(event) => void selectCity(event.target.value)}
              >
                <option value="">Select a city</option>
                {cities.map((city) => (
                  <option key={city.city_id} value={city.city_id}>{city.city_name}</option>
                ))}
              </select>
            </label>
            <label className="form-control">
              <span className="label-text mb-1">Zone</span>
              <select
                className="select select-bordered bg-base-100"
                value={zoneId}
                disabled={!cityId || locationsLoading}
                onChange={(event) => void selectZone(event.target.value)}
              >
                <option value="">Select a zone</option>
                {zones.map((zone) => (
                  <option key={zone.zone_id} value={zone.zone_id}>{zone.zone_name}</option>
                ))}
              </select>
            </label>
            <label className="form-control">
              <span className="label-text mb-1">Area</span>
              <select
                className="select select-bordered bg-base-100"
                value={areaId}
                disabled={!zoneId || locationsLoading}
                onChange={(event) => setAreaId(event.target.value)}
              >
                <option value="">Select an area</option>
                {areas.map((area) => (
                  <option key={area.area_id} value={area.area_id}>{area.area_name}</option>
                ))}
              </select>
            </label>
            {locationsLoading && (
              <p role="status" className="flex items-center gap-2 text-sm text-base-content/60">
                <span className="loading loading-spinner loading-sm" /> Loading locations...
              </p>
            )}
            <div className="modal-action">
              <button
                type="button"
                className="btn btn-ghost"
                disabled={busyOrderId === pathaoOrderId}
                onClick={() => setPathaoOrderId(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={!cityId || !zoneId || !areaId || busyOrderId === pathaoOrderId}
                onClick={() => void sendPathao()}
              >
                {busyOrderId === pathaoOrderId ? (
                  <span className="loading loading-spinner loading-sm" />
                ) : null}
                Create Pathao order
              </button>
            </div>
          </div>
          <button
            type="button"
            className="modal-backdrop"
            aria-label="Close Pathao location dialog"
            onClick={() => setPathaoOrderId(null)}
          />
        </div>
      )}
    </>
  );
}
