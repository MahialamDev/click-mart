import prisma from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { sendErrorResponse, sendResponse, withErrorHandler } from "@/lib/api-response";



// ==========================================
// GET CATEGORIES
// ==========================================

export const GET = withErrorHandler(async () => {
  try {


    const categories = await prisma.category.findMany({
      where: {
        isActive: true,
      },

      orderBy: {
        name: "asc",
      },
    });

    return sendResponse({
      success: true,
      statusCode: 200,
      message: "Categories fetched successfully.",
      data: categories,
    });
  } catch (error) {
    return sendErrorResponse(error);
  }
});

// ==========================================
// POST CATEGORY
// ==========================================

export const POST = withErrorHandler(async (request: Request) => {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      return sendResponse({
        success: false,
        statusCode: 401,
        message: "Unauthorized",
      });
    }
    if (currentUser.role !== "ADMIN") {
      return sendResponse({
        success: false,
        statusCode: 403,
        message: "Forbidden",
      });
    }

    const body = await request.json();

    const {
      name,
      slug,
      image,
      isActive = true,
    } = body;

    // ==============================
    // VALIDATION
    // ==============================

    if (!name || !slug) {
      return sendResponse({
        success: false,
        statusCode: 400,
        message: "Name and slug are required.",
      });
    }

    // ==============================
    // CHECK EXISTING
    // ==============================

    const existingCategory = await prisma.category.findFirst({
      where: {
        OR: [
          {
            name,
          },
          {
            slug,
          },
        ],
      },
    });

    if (existingCategory) {
      return sendResponse({
        success: false,
        statusCode: 409,
        message: "Category with this name or slug already exists.",
      });
    }

    // ==============================
    // CREATE
    // ==============================

    const category = await prisma.category.create({
      data: {
        name,
        slug,
        image: image || null,
        isActive,
      },
    });

    return sendResponse({
      success: true,
      statusCode: 201,
      message: "Category created successfully.",
      data: category,
    });
  } catch (error) {
    return sendErrorResponse(error);
  }
});