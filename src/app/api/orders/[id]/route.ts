import { requireUserRole } from "@/lib/api-auth";
import { ApiError, sendResponse, withErrorHandler } from "@/lib/api-response";
import prisma from "@/lib/prisma";

type Props = {
  params: Promise<{ id: string }>;
};

const orderStatuses = [
  "PENDING",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
] as const;

type OrderStatus = (typeof orderStatuses)[number];

const allowedTransitions: Record<OrderStatus, readonly OrderStatus[]> = {
  PENDING: ["PROCESSING", "CANCELLED"],
  PROCESSING: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
};

export const PATCH = withErrorHandler(async (request: Request, { params }: Props) => {
  const user = await requireUserRole("ADMIN", "SELLER");
  const { id } = await params;
  const body: unknown = await request.json();
  if (
    typeof body !== "object" ||
    body === null ||
    !("status" in body) ||
    typeof body.status !== "string" ||
    !orderStatuses.includes(body.status as (typeof orderStatuses)[number])
  ) {
    throw new ApiError("A valid order status is required.", 400);
  }

  const order = await prisma.order.findUnique({
    where: { id },
    select: {
      id: true,
      storeId: true,
      status: true,
      courierDispatchStatus: true,
    },
  });
  if (!order) throw new ApiError("Order not found.", 404);

  if (user.role === "SELLER") {
    const store = await prisma.store.findUnique({
      where: { ownerId: user.id },
      select: { id: true, status: true },
    });
    if (!store || store.status !== "APPROVED" || order.storeId !== store.id) {
      throw new ApiError("You may manage only orders for your approved store.", 403);
    }
  }
  if (order.courierDispatchStatus === "PROCESSING") {
    throw new ApiError("Courier dispatch is in progress; order status cannot be changed.", 409);
  }
  if (body.status === order.status) {
    return sendResponse({
      success: true,
      statusCode: 200,
      message: "Order status is unchanged.",
      data: order,
    });
  }
  if (!allowedTransitions[order.status].includes(body.status as OrderStatus)) {
    throw new ApiError(
      `An order cannot move from ${order.status} to ${body.status}.`,
      409,
    );
  }

  const updated = await prisma.order.update({
    where: { id },
    data: { status: body.status as OrderStatus },
    select: { id: true, status: true, updatedAt: true },
  });
  return sendResponse({
    success: true,
    statusCode: 200,
    message: "Order status updated successfully.",
    data: updated,
  });
});
