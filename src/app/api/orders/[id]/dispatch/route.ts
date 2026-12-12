import { requireUserRole } from "@/lib/api-auth";
import { ApiError, sendResponse, withErrorHandler } from "@/lib/api-response";
import {
  getCourierCredentials,
  getPathaoBaseUrl,
  getPathaoAccessToken,
} from "@/lib/courier";
import prisma from "@/lib/prisma";

type Props = {
  params: Promise<{ id: string }>;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function positiveId(value: unknown, field: string): number {
  const id = typeof value === "string" ? Number(value) : value;
  if (typeof id !== "number" || !Number.isSafeInteger(id) || id < 1) {
    throw new ApiError(`${field} must be a positive integer.`, 400);
  }
  return id;
}

function responseData(value: unknown): Record<string, unknown> {
  if (!isRecord(value)) return {};
  return isRecord(value.data) ? value.data : value;
}

export const POST = withErrorHandler(async (request: Request, { params }: Props) => {
  const user = await requireUserRole("ADMIN", "SELLER");
  const { id } = await params;
  const body: unknown = await request.json();
  if (!isRecord(body) || (body.provider !== "STEADFAST" && body.provider !== "PATHAO")) {
    throw new ApiError("Courier provider must be STEADFAST or PATHAO.", 400);
  }
  const provider = body.provider;
  const credentials = await getCourierCredentials(user);
  if (!credentials) {
    throw new ApiError("Save courier credentials before dispatching orders.", 409);
  }

  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      address: true,
      items: {
        include: {
          product: { select: { title: true } },
        },
      },
    },
  });
  if (!order) throw new ApiError("Order not found.", 404);
  const recipientName = order.customerName ?? order.address?.name;
  const recipientPhone = order.customerPhone ?? order.address?.phone;
  const recipientCity = order.shippingCity ?? order.address?.city;
  const recipientAddress =
    order.shippingAddress ?? order.address?.fullAddres;
  if (!recipientName || !recipientPhone || !recipientCity || !recipientAddress) {
    throw new ApiError("The order is missing required delivery details.", 409);
  }

  if (user.role === "SELLER") {
    if (order.storeId !== credentials.storeId) {
      throw new ApiError("You may dispatch only orders for your store.", 403);
    }
  }
  if (order.paymentMethod === "ONLINE" && order.paymentStatus !== "PAID") {
    throw new ApiError("Online payment must be confirmed before dispatch.", 409);
  }
  if (
    order.status === "SHIPPED" ||
    order.status === "DELIVERED" ||
    order.status === "CANCELLED"
  ) {
    throw new ApiError("This order is not eligible for courier dispatch.", 409);
  }

  const pathaoIds =
    provider === "PATHAO"
      ? {
          cityId: positiveId(body.cityId, "cityId"),
          zoneId: positiveId(body.zoneId, "zoneId"),
          areaId: positiveId(body.areaId, "areaId"),
        }
      : null;
  if (
    provider === "STEADFAST" &&
    (!credentials.steadfastApiKey || !credentials.steadfastSecretKey)
  ) {
    throw new ApiError("Complete Steadfast credentials must be saved first.", 409);
  }
  if (provider === "PATHAO") {
    if (!credentials.pathaoStoreId || !/^\d+$/.test(credentials.pathaoStoreId)) {
      throw new ApiError("A valid Pathao store ID must be saved in courier settings.", 409);
    }
    const phone = recipientPhone.replace(/\D/g, "");
    if (!/^01\d{9}$/.test(phone)) {
      throw new ApiError("Pathao requires an 11-digit Bangladesh recipient phone number.", 400);
    }
    if (recipientAddress.length < 10) {
      throw new ApiError("The delivery address is too short for Pathao.", 400);
    }
  }

  const claim = await prisma.order.updateMany({
    where: {
      id,
      courierDispatchStatus: { in: ["NOT_SENT", "FAILED"] },
      status: { in: ["PENDING", "PROCESSING"] },
    },
    data: {
      courierProvider: provider,
      courierDispatchStatus: "PROCESSING",
    },
  });
  if (claim.count !== 1) {
    throw new ApiError("This order is already being dispatched or has been dispatched.", 409);
  }

  let dispatch: { consignmentId: string; trackingCode: string };
  try {
    let payload: unknown;
    if (provider === "STEADFAST") {
      const response = await fetch(
        "https://portal.packzy.com/api/v1/create_order",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Api-Key": credentials.steadfastApiKey!,
            "Secret-Key": credentials.steadfastSecretKey!,
          },
          body: JSON.stringify({
            invoice: order.id,
            recipient_name: recipientName,
            recipient_phone: recipientPhone,
            recipient_address: `${recipientAddress}, ${recipientCity}`,
            cod_amount:
              order.paymentMethod === "COD" ? Math.round(order.totalAmount) : 0,
            note: order.items.map((item) => item.product.title).join(", ").slice(0, 200),
          }),
          signal: AbortSignal.timeout(20_000),
        },
      );
      if (!response.ok) throw new Error("Courier request failed.");
      payload = await response.json();
    } else {
      const token = await getPathaoAccessToken(credentials);
      const totalQuantity = order.items.reduce((sum, item) => sum + item.quantity, 0);
      const response = await fetch(
        `${getPathaoBaseUrl(credentials.pathaoEnvironment)}/aladdin/api/v1/orders`,
        {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            store_id: Number(credentials.pathaoStoreId),
            merchant_order_id: order.id,
            recipient_name: recipientName,
            recipient_phone: recipientPhone.replace(/\D/g, ""),
            recipient_address: `${recipientAddress}, ${recipientCity}`,
            recipient_city: pathaoIds?.cityId,
            recipient_zone: pathaoIds?.zoneId,
            recipient_area: pathaoIds?.areaId,
            delivery_type: 48,
            item_type: 2,
            item_quantity: totalQuantity,
            item_weight: 0.5,
            amount_to_collect:
              order.paymentMethod === "COD" ? Math.round(order.totalAmount) : 0,
            item_description: order.items
              .map((item) => item.product.title)
              .join(", ")
              .slice(0, 200),
          }),
          signal: AbortSignal.timeout(20_000),
        },
      );
      if (!response.ok) throw new Error("Courier request failed.");
      payload = await response.json();
    }

    const result = responseData(payload);
    const consignmentId =
      result.consignment_id ?? result.consignmentId ?? result.consignment_number;
    const trackingCode =
      result.tracking_code ?? result.trackingCode ?? result.tracking_number;
    if (
      (typeof consignmentId !== "string" && typeof consignmentId !== "number") &&
      (typeof trackingCode !== "string" && typeof trackingCode !== "number")
    ) {
      throw new Error("Courier did not return a tracking reference.");
    }
    dispatch = {
      consignmentId: String(consignmentId ?? trackingCode),
      trackingCode: String(trackingCode ?? consignmentId),
    };
  } catch {
    await prisma.order.updateMany({
      where: { id, courierDispatchStatus: "PROCESSING" },
      data: { courierDispatchStatus: "FAILED" },
    });
    throw new ApiError(
      `${provider === "PATHAO" ? "Pathao" : "Steadfast"} dispatch failed. Check the courier settings and order details.`,
      502,
    );
  }

  const updated = await prisma.order.update({
    where: { id },
    data: {
      courierProvider: provider,
      courierConsignmentId: dispatch.consignmentId,
      courierTrackingCode: dispatch.trackingCode,
      courierDispatchStatus: "SENT",
      status: "SHIPPED",
    },
    select: {
      id: true,
      status: true,
      courierProvider: true,
      courierConsignmentId: true,
      courierTrackingCode: true,
      courierDispatchStatus: true,
      updatedAt: true,
    },
  });
  return sendResponse({
    success: true,
    statusCode: 200,
    message: `${provider === "PATHAO" ? "Pathao" : "Steadfast"} dispatch created.`,
    data: updated,
  });
});
