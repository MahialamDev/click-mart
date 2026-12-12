import { requireUserRole } from "@/lib/api-auth";
import { ApiError, sendResponse, withErrorHandler } from "@/lib/api-response";
import prisma from "@/lib/prisma";

type Props = {
  params: Promise<{ id: string }>;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function parseAddress(body: Record<string, unknown>) {
  const fields = ["title", "name", "phone", "city", "fullAddress"] as const;
  const parsed = {} as Record<(typeof fields)[number], string>;
  for (const field of fields) {
    const value = body[field];
    if (typeof value !== "string" || !value.trim()) {
      throw new ApiError(`${field} is required.`, 400);
    }
    parsed[field] = value.trim();
  }
  if (
    parsed.title.length > 32 ||
    parsed.name.length > 100 ||
    parsed.phone.length > 40 ||
    parsed.city.length > 100 ||
    parsed.fullAddress.length > 300
  ) {
    throw new ApiError("One or more address fields exceed the allowed length.", 400);
  }
  if (!/^\+?[0-9\s().-]{6,40}$/.test(parsed.phone)) {
    throw new ApiError("Phone number must be valid.", 400);
  }
  return parsed;
}

export const PATCH = withErrorHandler(async (request: Request, { params }: Props) => {
  const user = await requireUserRole();
  const { id } = await params;
  const body: unknown = await request.json();
  if (!isRecord(body)) throw new ApiError("A valid address is required.", 400);
  const address = parseAddress(body);
  const existingOrders = await prisma.order.count({ where: { addressId: id } });
  if (existingOrders > 0) {
    throw new ApiError(
      "This address is linked to an order. Add a new address to preserve its delivery history.",
      409,
    );
  }
  const updated = await prisma.address.updateMany({
    where: { id, userId: user.id },
    data: {
      title: address.title,
      name: address.name,
      phone: address.phone,
      city: address.city,
      fullAddres: address.fullAddress,
    },
  });
  if (updated.count === 0) throw new ApiError("Address not found.", 404);
  const result = await prisma.address.findUniqueOrThrow({ where: { id } });

  return sendResponse({
    success: true,
    statusCode: 200,
    message: "Address updated successfully.",
    data: { ...result, fullAddress: result.fullAddres },
  });
});

export const DELETE = withErrorHandler(async (_request: Request, { params }: Props) => {
  const user = await requireUserRole();
  const { id } = await params;
  const address = await prisma.address.findFirst({
    where: { id, userId: user.id },
    select: { id: true },
  });
  if (!address) throw new ApiError("Address not found.", 404);
  const existingOrders = await prisma.order.count({
    where: { addressId: address.id },
  });
  if (existingOrders > 0) {
    throw new ApiError("This address is attached to an order and cannot be deleted.", 409);
  }
  await prisma.address.delete({ where: { id: address.id } });
  return sendResponse({
    success: true,
    statusCode: 200,
    message: "Address deleted successfully.",
  });
});
