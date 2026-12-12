import prisma from "@/lib/prisma";
import { createId } from "@paralleldrive/cuid2";
import { getCurrentUser } from "@/lib/auth";
import { sendErrorResponse, sendResponse, withErrorHandler } from "@/lib/api-response";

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
      description,
      sku,
      stock,
      images,
      colors,
      features,
      addedById,
    } = body;

    const currentUser = await getCurrentUser();
    if (!currentUser) {
      return sendResponse({
        success: false,
        statusCode: 401,
        message: "Unauthorized",
      });
    }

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
    const categoryId = searchParams.get("categoryId") || "";

    const page = Math.max(
      Number(searchParams.get("page")) || 1,
      1
    );

    const limit = Math.min(
      Math.max(Number(searchParams.get("limit")) || 10, 1),
      100
    );

    const skip = (page - 1) * limit;

    // ================================
    // WHERE CONDITION
    // ================================

    const where = {
      ...(search
        ? {
            OR: [
              {
                title: {
                  contains: search,
                  mode: "insensitive" as const,
                },
              },
              {
                brand: {
                  contains: search,
                  mode: "insensitive" as const,
                },
              },
              {
                sku: {
                  contains: search,
                  mode: "insensitive" as const,
                },
              },
            ],
          }
        : {}),

      ...(categoryId
        ? {
            categoryId,
          }
        : {}),
    };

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

          addedBy: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },

        orderBy: {
          createdAt: "desc",
        },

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