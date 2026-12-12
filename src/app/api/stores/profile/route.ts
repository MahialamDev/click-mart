import { requireUserRole } from "@/lib/api-auth";
import { ApiError, sendResponse, withErrorHandler } from "@/lib/api-response";
import prisma from "@/lib/prisma";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function nullableText(body: Record<string, unknown>, key: string, limit: number) {
  const value = body[key];
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string") throw new ApiError(`${key} must be a string.`, 400);
  const text = value.trim();
  if (text.length > limit) {
    throw new ApiError(`${key} must not exceed ${limit} characters.`, 400);
  }
  return text || null;
}

function imageUrl(value: string | null, label: string) {
  if (!value) return null;
  try {
    if (new URL(value).protocol !== "https:") throw new Error("Invalid protocol");
  } catch {
    throw new ApiError(`${label} must be a valid HTTPS image URL.`, 400);
  }
  return value;
}

export const PATCH = withErrorHandler(async (request: Request) => {
  const user = await requireUserRole("SELLER");
  const body: unknown = await request.json();
  if (!isRecord(body)) throw new ApiError("A valid store profile is required.", 400);

  const store = await prisma.store.findUnique({
    where: { ownerId: user.id },
    select: { id: true, status: true },
  });
  if (!store || store.status !== "APPROVED") {
    throw new ApiError("An approved store is required to edit its profile.", 403);
  }

  const logo = imageUrl(nullableText(body, "logo", 2048), "Logo");
  const banner = imageUrl(nullableText(body, "banner", 2048), "Banner");
  const description = nullableText(body, "description", 2000);
  const phone = nullableText(body, "phone", 40);
  const address = nullableText(body, "address", 500);
  if (phone && !/^\+?[0-9\s().-]{6,40}$/.test(phone)) {
    throw new ApiError("Phone number must be valid.", 400);
  }

  const updated = await prisma.store.update({
    where: { id: store.id },
    data: { logo, banner, description, phone, address },
    select: {
      id: true,
      name: true,
      slug: true,
      logo: true,
      banner: true,
      description: true,
      phone: true,
      address: true,
      status: true,
      updatedAt: true,
    },
  });

  return sendResponse({
    success: true,
    statusCode: 200,
    message: "Store profile updated successfully.",
    data: updated,
  });
});
