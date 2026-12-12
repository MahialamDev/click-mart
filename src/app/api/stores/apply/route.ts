import { Prisma } from "@/generated/prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { ApiError, sendResponse, withErrorHandler } from "@/lib/api-response";
import prisma from "@/lib/prisma";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const slugify = (value: string): string =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const optionalText = (
  value: unknown,
  fieldName: string,
  maxLength: number,
): string | null => {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string" || value.trim().length > maxLength) {
    throw new ApiError(`${fieldName} must be a string up to ${maxLength} characters.`, 400);
  }
  return value.trim();
};

export const POST = withErrorHandler(async (request: Request) => {
  const user = await getCurrentUser();
  if (!user) {
    throw new ApiError("Sign in to apply for a store.", 401);
  }
  if (user.role !== "USER") {
    throw new ApiError("Only customer accounts can apply for a store.", 403);
  }

  const body: unknown = await request.json();
  if (!isRecord(body)) {
    throw new ApiError("A valid store application is required.", 400);
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const slugInput = typeof body.slug === "string" ? body.slug : name;
  const slug = slugify(slugInput);
  if (name.length < 2 || name.length > 80) {
    throw new ApiError("Store name must be between 2 and 80 characters.", 400);
  }
  if (!slug || slug.length > 80) {
    throw new ApiError("Enter a valid store name or slug.", 400);
  }

  const logo = optionalText(body.logo, "Logo URL", 2048);
  if (logo) {
    let logoUrl: URL;
    try {
      logoUrl = new URL(logo);
    } catch {
      throw new ApiError("Logo must be a valid HTTPS image URL.", 400);
    }
    if (logoUrl.protocol !== "https:") {
      throw new ApiError("Logo must be a valid HTTPS image URL.", 400);
    }
  }

  const phone = optionalText(body.phone, "Phone", 32);
  const address = optionalText(body.address, "Address", 500);
  const description = optionalText(body.description, "Description", 2000);
  if (!phone || !address || !description) {
    throw new ApiError("Phone, address, and description are required.", 400);
  }

  const existingStore = await prisma.store.findUnique({
    where: { ownerId: user.id },
    select: { id: true, name: true, slug: true, status: true },
  });
  if (existingStore) {
    throw new ApiError("You already have a store application.", 409, {
      store: existingStore,
    });
  }

  const existingSlug = await prisma.store.findUnique({
    where: { slug },
    select: { id: true },
  });
  if (existingSlug) {
    throw new ApiError("This store slug is already in use.", 409, {
      field: "slug",
    });
  }

  let store;
  try {
    store = await prisma.store.create({
      data: {
        name,
        slug,
        logo,
        phone,
        address,
        description,
        ownerId: user.id,
      },
      select: {
        id: true,
        name: true,
        slug: true,
        logo: true,
        phone: true,
        address: true,
        description: true,
        status: true,
        createdAt: true,
      },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new ApiError(
        "A store application already exists or this slug is already in use.",
        409,
      );
    }
    throw error;
  }

  return sendResponse({
    success: true,
    statusCode: 201,
    message: "Your store application has been submitted for review.",
    data: store,
  });
});
