import prisma from "@/lib/prisma";
import { createId } from "@paralleldrive/cuid2";
import {
  ApiError,
  sendErrorResponse,
  sendResponse,
  withErrorHandler,
} from "@/lib/api-response";
import { Prisma } from "@/generated/prisma/client";
import { requireUserRole } from "@/lib/api-auth";

export const POST = withErrorHandler(async (request: Request) => {
  try {
    const body = await request.json();

    const {
      title,
      brand,
      categoryId,
      costPrice,
      price,
      originalPrice,
      discount,
      rating,
      totalReviews,
      description,
      sku,
      stock,
      images,
      colors,
      features,
      addedById,
    } = body;

    const currentUser = await requireUserRole("ADMIN", "SELLER");

    if (addedById && addedById !== currentUser.id) {
      return sendResponse({
        success: false,
        statusCode: 403,
        message: "Cannot create a product for another user.",
      });
    }

    // Required field validation
    if (
      !title ||
      !price ||
      !sku ||
      !description ||
      !categoryId
    ) {
      return sendResponse({
        success: false,
        statusCode: 400,
        message: "Required fields are missing.",
      });
    }

    if (rating !== undefined && (typeof rating !== "number" || !Number.isFinite(rating))) {
      return sendResponse({
        success: false,
        statusCode: 400,
        message: "Rating must be a finite number.",
      });
    }

    if (
      totalReviews !== undefined &&
      (typeof totalReviews !== "number" ||
        !Number.isInteger(totalReviews) ||
        totalReviews < 0)
    ) {
      return sendResponse({
        success: false,
        statusCode: 400,
        message: "totalReviews must be a non-negative integer.",
      });
    }

    // Check SKU already exists
    const existingProduct = await prisma.product.findUnique({
      where: {
        sku,
      },
    });

    if (existingProduct) {
      return sendResponse({
        success: false,
        statusCode: 409,
        message: "Product with this SKU already exists.",
      });
    }

    // Check user exists
    const user = await prisma.user.findUnique({
      where: {
        id: currentUser.id,
      },
    });

    if (!user) {
      return sendResponse({
        success: false,
        statusCode: 404,
        message: "User not found.",
      });
    }

    let sellerStoreId: string | undefined;
    if (currentUser.role === "SELLER") {
      const store = await prisma.store.findUnique({
        where: { ownerId: currentUser.id },
        select: { id: true, status: true },
      });
      if (!store || store.status !== "APPROVED") {
        throw new ApiError("An approved store is required to add products.", 403);
      }
      sellerStoreId = store.id;
    }

    // Check categories exist

    const id = createId();

    // slug generate
    function slugify(text: string) {
    return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}
    const slug = `${slugify(title)}-${id}`;

    // Create product
    const product = await prisma.product.create({
      data: {
        id,
        title,
        slug,
        brand,
        costPrice,
        price,
        originalPrice,
        discount,
        ...(rating !== undefined ? { rating } : {}),
        ...(totalReviews !== undefined ? { totalReviews } : {}),
        description,
        sku,
        stock: stock ?? 0,

        // Product → Category relation
          category: {
              connect: {
                id: categoryId
              },
          },

        // Product → User relation
        addedBy: {
          connect: {
            id: currentUser.id,
          },
        },
        ...(sellerStoreId
          ? { store: { connect: { id: sellerStoreId } } }
          : {}),

        // Product Images
        images: {
          create:
            images?.map(
              (
                image: {
                  url: string;
                  alt?: string;
                  sortOrder?: number;
                },
                index: number
              ) => ({
                url: image.url,
                alt: image.alt,
                sortOrder: image.sortOrder ?? index,
              })
            ) ?? [],
        },

        // Product Colors
        colors: {
          create:
            colors?.map(
              (color: {
                name: string;
                className?: string;
              }) => ({
                name: color.name,
                className: color.className,
              })
            ) ?? [],
        },

        // Product Features
        features: {
  create:
    features?.map(
      (
        feature: {
          title: string;
        },
        index: number
      ) => ({
        title: feature.title,
        sortOrder: index,
      })
    ) ?? [],
},
      },

      // Return created relations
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
        addedBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    return sendResponse({
      success: true,
      statusCode: 201,
      message: "Product created successfully.",
      data: product,
    });
  } catch (error) {
    return sendErrorResponse(error);
  }
});

// get 


export const GET = withErrorHandler(async (request: Request) => {
  try {
    const { searchParams } = new URL(request.url);

    const search = searchParams.get("search")?.trim() || "";
    const storeSlug = searchParams.get("store")?.trim() || "";
    const categoryValues = [
      ...searchParams.getAll("category"),
      ...searchParams.getAll("categoryId"),
    ]
      .flatMap((value) => value.split(","))
      .map((value) => value.trim())
      .filter(Boolean);

    const parseNumberParam = (
      name: string,
      minimum: number,
      maximum?: number,
    ): number | undefined => {
      const rawValue = searchParams.get(name);
      if (rawValue === null || rawValue.trim() === "") return undefined;

      const value = Number(rawValue);
      if (
        !Number.isFinite(value) ||
        value < minimum ||
        (maximum !== undefined && value > maximum)
      ) {
        throw new ApiError(
          `${name} must be a number between ${minimum} and ${maximum ?? "infinity"}.`,
          400,
          { parameter: name, value: rawValue },
        );
      }
      return value;
    };

    const parseIntegerParam = (name: string, defaultValue: number): number => {
      const rawValue = searchParams.get(name);
      if (rawValue === null || rawValue.trim() === "") return defaultValue;

      const value = Number(rawValue);
      if (!Number.isSafeInteger(value) || value < 1) {
        throw new ApiError(`${name} must be a positive integer.`, 400, {
          parameter: name,
          value: rawValue,
        });
      }
      return value;
    };

    const minPrice = parseNumberParam("minPrice", 0);
    const maxPrice = parseNumberParam("maxPrice", 0);
    const minRating = parseNumberParam("minRating", 0, 5);
    if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
      throw new ApiError("minPrice cannot be greater than maxPrice.", 400, {
        minPrice,
        maxPrice,
      });
    }

    const inStockParam = searchParams.get("inStock")?.toLowerCase();
    if (inStockParam && inStockParam !== "true" && inStockParam !== "false") {
      throw new ApiError('inStock must be either "true" or "false".', 400, {
        parameter: "inStock",
        value: inStockParam,
      });
    }
    const inStock = inStockParam === "true";

    const sort = searchParams.get("sort") || "newest";
    const allowedSorts = ["newest", "price_asc", "price_desc", "rating"];
    if (!allowedSorts.includes(sort)) {
      throw new ApiError("Invalid sort value.", 400, {
        parameter: "sort",
        allowedValues: allowedSorts,
      });
    }

    const page = parseIntegerParam("page", 1);
    const limit = Math.min(parseIntegerParam("limit", 10), 100);

    const skip = (page - 1) * limit;

    const conditions: Prisma.ProductWhereInput[] = [];
    conditions.push({
      OR: [
        { storeId: null },
        { store: { is: { status: "APPROVED" } } },
      ],
    });

    if (storeSlug) {
      const store = await prisma.store.findUnique({
        where: { slug: storeSlug },
        select: { id: true, status: true },
      });
      if (!store || store.status !== "APPROVED") {
        throw new ApiError("Store not found.", 404);
      }
      conditions.push({ storeId: store.id });
    }

    if (search) {
      conditions.push({
        OR: [
          { title: { contains: search, mode: "insensitive" } },
          { description: { contains: search, mode: "insensitive" } },
          { brand: { contains: search, mode: "insensitive" } },
          { sku: { contains: search, mode: "insensitive" } },
          {
            category: {
              is: {
                name: { contains: search, mode: "insensitive" },
              },
            },
          },
        ],
      });
    }

    if (categoryValues.length > 0) {
      const matchedCategories = await prisma.category.findMany({
        where: {
          OR: [
            { id: { in: categoryValues } },
            { slug: { in: categoryValues } },
          ],
        },
        select: { id: true },
      });
      conditions.push({
        categoryId: { in: matchedCategories.map((category) => category.id) },
      });
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      conditions.push({
        price: {
          ...(minPrice !== undefined ? { gte: minPrice } : {}),
          ...(maxPrice !== undefined ? { lte: maxPrice } : {}),
        },
      });
    }

    if (inStock) conditions.push({ stock: { gt: 0 } });
    if (minRating !== undefined) conditions.push({ rating: { gte: minRating } });

    const where: Prisma.ProductWhereInput =
      conditions.length > 0 ? { AND: conditions } : {};

    const orderBy: Prisma.ProductOrderByWithRelationInput[] =
      sort === "price_asc"
        ? [{ price: "asc" }, { createdAt: "desc" }]
        : sort === "price_desc"
          ? [{ price: "desc" }, { createdAt: "desc" }]
          : sort === "rating"
            ? [{ rating: "desc" }, { createdAt: "desc" }]
            : [{ createdAt: "desc" }];

    // ================================
    // GET PRODUCTS + TOTAL COUNT
    // ================================

    const [products, totalProducts] = await Promise.all([
      prisma.product.findMany({
        where,

        include: {
          category: true,

          images: {
            orderBy: {
              sortOrder: "asc",
            },
          },

          colors: true,

          features: {
            orderBy: {
              sortOrder: "asc",
            },
          },

          store: {
            select: {
              id: true,
              name: true,
              slug: true,
              logo: true,
              status: true,
            },
          },

          addedBy: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },

        orderBy,

        skip,
        take: limit,
      }),

      prisma.product.count({
        where,
      }),
    ]);

    // ================================
    // PAGINATION
    // ================================

    const totalPages = Math.ceil(totalProducts / limit);

    return sendResponse({
      success: true,
      statusCode: 200,
      message: "Products fetched successfully.",
      data: products,
      meta: {
        pagination: {
          currentPage: page,
          limit,
          totalProducts,
          totalPages,
          hasNextPage: page < totalPages,
          hasPreviousPage: page > 1,
        },
      },
    });
  } catch (error) {
    return sendErrorResponse(error);
  }
});