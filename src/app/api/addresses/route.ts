import { requireUserRole } from "@/lib/api-auth";
import { ApiError, sendResponse, withErrorHandler } from "@/lib/api-response";
import prisma from "@/lib/prisma";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function parseAddress(body: Record<string, unknown>) {
  const fields = ["title", "name", "phone", "city", "fullAddress"] as const;
  const address = Object.fromEntries(
    fields.map((field) => {
      const value = body[field];
      if (typeof value !== "string" || !value.trim()) {
        throw new ApiError(`${field} is required.`, 400);
      }
      return [field, value.trim()];
    }),
  ) as Record<(typeof fields)[number], string>;

  if (
    address.title.length > 32 ||
    address.name.length > 100 ||
    address.phone.length > 40 ||
    address.city.length > 100 ||
    address.fullAddress.length > 300
  ) {
    throw new ApiError("One or more address fields exceed the allowed length.", 400);
  }
  if (!/^\+?[0-9\s().-]{6,40}$/.test(address.phone)) {
    throw new ApiError("Phone number must be valid.", 400);
  }
  return address;
}

export const GET = withErrorHandler(async () => {
  const user = await requireUserRole();
  const addresses = await prisma.address.findMany({
    where: { userId: user.id },
    orderBy: { title: "asc" },
  });
  return sendResponse({
    success: true,
    statusCode: 200,
    message: "Addresses fetched successfully.",
    data: addresses.map(({ fullAddres, ...address }) => ({
      ...address,
      fullAddress: fullAddres,
    })),
  });
});

export const POST = withErrorHandler(async (request: Request) => {
  const user = await requireUserRole();
  const body: unknown = await request.json();
  if (!isRecord(body)) throw new ApiError("A valid address is required.", 400);
  const address = parseAddress(body);
  const created = await prisma.address.create({
    data: {
      userId: user.id,
      title: address.title,
      name: address.name,
      phone: address.phone,
      city: address.city,
      fullAddres: address.fullAddress,
    },
  });

  return sendResponse({
    success: true,
    statusCode: 201,
    message: "Address saved successfully.",
    data: { ...created, fullAddress: created.fullAddres },
  });
});
