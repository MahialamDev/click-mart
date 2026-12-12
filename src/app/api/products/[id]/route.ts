import prisma from "@/lib/prisma";
import { sendErrorResponse, sendResponse, withErrorHandler } from "@/lib/api-response";
import { requireUserRole } from "@/lib/api-auth";
import { ApiError } from "@/lib/api-response";
import { Prisma } from "@/generated/prisma/client";
import { getCurrentUser } from "@/lib/auth";

type Props = {
  params: Promise<{ id: string }>;
};

// get single product
export const GET = withErrorHandler(async (
  request: Request,
  { params }: Props,
) => {
  try {
    const { id } = await params;
    const user = await getCurrentUser();

    const product = await prisma.product.findFirst({
      where: {
        id,
        ...(user?.role === "ADMIN"
          ? {}
          : {
              OR: [
                { storeId: null },
                { store: { is: { status: "APPROVED" as const } } },
              ],
            }),
      },
      include: {
        category: true,

        images: true,
        colors: true,
        features: true,
        store: {
          select: {
            id: true,
            name: true,
            slug: true,
            logo: true,
            status: true,
          },
        },

        reviews: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                imageUrl: true,
              },
            },
          },

          orderBy: {
            createdAt: "desc",
          },

          take: 1,
        },
      },
    });

    // Product পাওয়া যায়নি
    if (!product) {
      return sendResponse({
        success: false,
        statusCode: 404,
        message: "Product not found",
      });
    }

    const reviewSummary = await prisma.reviews.aggregate({
      where: { productId: id },
      _avg: { rating: true },
      _count: { _all: true },
    });

    return sendResponse({
      success: true,
      statusCode: 200,
      message: "Product fetched successfully.",
      data: {
        ...product,
        rating: Number((reviewSummary._avg.rating ?? 0).toFixed(1)),
        totalReviews: reviewSummary._count._all,
      },
    });
  } catch (err) {
    return sendErrorResponse(err);
  }
});

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function requiredString(
  body: Record<string, unknown>,
  field: string,
  minLength: number,
  maxLength: number,
): string {
  const value = body[field];
  if (
    typeof value !== "string" ||
    value.trim().length < minLength ||
    value.trim().length > maxLength
  ) {
    throw new ApiError(`${field} must be between ${minLength} and ${maxLength} characters.`, 400);
  }
  return value.trim();
}

function optionalNumber(
  body: Record<string, unknown>,
  field: string,
  minimum: number,
): number | null {
  const value = body[field];
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "number" || !Number.isFinite(value) || value < minimum) {
    throw new ApiError(`${field} must be a number greater than or equal to ${minimum}.`, 400);
  }
  return value;
}

async function authorizeProductManager(productId: string) {
  const user = await requireUserRole("ADMIN", "SELLER");
  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { id: true, storeId: true },
  });
  if (!product) throw new ApiError("Product not found.", 404);
  if (user.role === "SELLER") {
    const store = await prisma.store.findUnique({
      where: { ownerId: user.id },
      select: { id: true, status: true },
    });
    if (!store || store.status !== "APPROVED" || product.storeId !== store.id) {
      throw new ApiError("You may manage only products in your approved store.", 403);
    }
  }
  return product;
}

export const PATCH = withErrorHandler(async (request: Request, { params }: Props) => {
  const { id } = await params;
  await authorizeProductManager(id);
  const body: unknown = await request.json();
  if (!isRecord(body)) throw new ApiError("A valid product payload is required.", 400);

  const title = requiredString(body, "title", 3, 100);
  const brand = requiredString(body, "brand", 2, 100);
  const categoryId = requiredString(body, "categoryId", 1, 100);
  const sku = requiredString(body, "sku", 3, 100);
  const description = requiredString(body, "description", 20, 5000);
  const price = optionalNumber(body, "price", 0.01);
  const stockValue = body.stock;
  if (
    typeof stockValue !== "number" ||
    !Number.isSafeInteger(stockValue) ||
    stockValue < 0
  ) {
    throw new ApiError("stock must be a non-negative integer.", 400);
  }
  if (price === null) throw new ApiError("price is required.", 400);

  const costPrice = optionalNumber(body, "costPrice", 0);
  const originalPrice = optionalNumber(body, "originalPrice", 0);
  const discount =
    body.discount === undefined || body.discount === null || body.discount === ""
      ? null
      : requiredString(body, "discount", 1, 20);
  if (body.images !== undefined && !Array.isArray(body.images)) {
    throw new ApiError("images must be an array.", 400);
  }
  const images = (body.images as unknown[] | undefined) ?? [];
  if (images.length === 0) throw new ApiError("At least one product image is required.", 400);
  const parsedImages = images.map((image, index) => {
    if (!isRecord(image)) throw new ApiError(`Image ${index + 1} is invalid.`, 400);
    const url = requiredString(image, "url", 1, 2048);
    try {
      if (new URL(url).protocol !== "https:") throw new Error("Invalid protocol");
    } catch {
      throw new ApiError(`Image ${index + 1} must use a secure HTTPS URL.`, 400);
    }
    return {
      url,
      alt:
        typeof image.alt === "string" && image.alt.trim()
          ? image.alt.trim().slice(0, 200)
          : null,
      sortOrder: index,
    };
  });

  const rawColors = body.colors === undefined ? [] : body.colors;
  if (!Array.isArray(rawColors)) throw new ApiError("colors must be an array.", 400);
  const colors = rawColors.flatMap((color) => {
    if (!isRecord(color)) throw new ApiError("A product color is invalid.", 400);
    if (typeof color.name !== "string" || !color.name.trim()) return [];
    return [{
      name: requiredString(color, "name", 2, 60),
      className:
        typeof color.className === "string" && color.className.trim()
          ? color.className.trim().slice(0, 100)
          : null,
    }];
  });
  if (new Set(colors.map((color) => color.name.toLowerCase())).size !== colors.length) {
    throw new ApiError("Product colors must have unique names.", 400);
  }

  const rawFeatures = body.features === undefined ? [] : body.features;
  if (!Array.isArray(rawFeatures)) throw new ApiError("features must be an array.", 400);
  const features = rawFeatures.flatMap((feature) => {
    if (!isRecord(feature)) throw new ApiError("A product feature is invalid.", 400);
    if (typeof feature.title !== "string" || !feature.title.trim()) return [];
    return [{ title: requiredString(feature, "title", 3, 200) }];
  });

  const product = await prisma.product.update({
    where: { id },
    data: {
      title,
      slug: `${title.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-${id}`,
      brand,
      category: { connect: { id: categoryId } },
      costPrice,
      price,
      originalPrice,
      discount,
      stock: stockValue,
      sku,
      description,
      images: { deleteMany: {}, create: parsedImages },
      colors: { deleteMany: {}, create: colors },
      features: {
        deleteMany: {},
        create: features.map((feature, sortOrder) => ({
          ...feature,
          sortOrder,
        })),
      },
    },
    include: {
      category: true,
      images: { orderBy: { sortOrder: "asc" } },
      colors: true,
      features: { orderBy: { sortOrder: "asc" } },
      store: {
        select: { id: true, name: true, slug: true, logo: true, status: true },
      },
      addedBy: { select: { id: true, name: true, email: true } },
    },
  });

  return sendResponse({
    success: true,
    statusCode: 200,
    message: "Product updated successfully.",
    data: product,
  });
});

export const DELETE = withErrorHandler(async (_request: Request, { params }: Props) => {
  const { id } = await params;
  await authorizeProductManager(id);
  const [orderCount, reviewCount] = await Promise.all([
    prisma.orderItem.count({ where: { productId: id } }),
    prisma.reviews.count({ where: { productId: id } }),
  ]);
  if (orderCount > 0 || reviewCount > 0) {
    throw new ApiError(
      "Products with order or review history cannot be deleted.",
      409,
    );
  }

  try {
    await prisma.$transaction(async (transaction) => {
      await transaction.cartItem.deleteMany({ where: { productId: id } });
      await transaction.product.delete({ where: { id } });
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2003"
    ) {
      throw new ApiError(
        "This product is still linked to order history and cannot be deleted.",
        409,
      );
    }
    throw error;
  }

  return sendResponse({
    success: true,
    statusCode: 200,
    message: "Product deleted successfully.",
  });
});