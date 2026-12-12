import prisma from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { sendErrorResponse, sendResponse, withErrorHandler } from "@/lib/api-response";

export const GET = withErrorHandler(async (
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) => {
  try {
    const { id } = await params;
    const currentUser = await getCurrentUser();

    if (!currentUser) {
      return sendResponse({
        success: false,
        statusCode: 401,
        message: "Unauthorized",
      });
    }
    if (currentUser.role !== "ADMIN" && currentUser.id !== id) {
      return sendResponse({
        success: false,
        statusCode: 403,
        message: "Forbidden",
      });
    }

    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        imageUrl: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      return sendResponse({
        success: false,
        statusCode: 404,
        message: "User not found",
      });
    }

    return sendResponse({
      success: true,
      statusCode: 200,
      message: "User fetched successfully.",
      data: user,
    });
  } catch (error) {
    return sendErrorResponse(error);
  }
});

export const PATCH = withErrorHandler(async (
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) => {
  try {
    const { id } = await params;
    const currentUser = await getCurrentUser();

    if (!currentUser) {
      return sendResponse({
        success: false,
        statusCode: 401,
        message: "Unauthorized",
      });
    }
    if (currentUser.role !== "ADMIN" && currentUser.id !== id) {
      return sendResponse({
        success: false,
        statusCode: 403,
        message: "Forbidden",
      });
    }

    const body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return sendResponse({
        success: false,
        statusCode: 400,
        message: "Invalid profile data.",
      });
    }
    if (typeof body.name !== "string" || !body.name.trim()) {
      return sendResponse({
        success: false,
        statusCode: 400,
        message: "A non-empty name is required.",
      });
    }
    if (
      body.imageUrl !== null &&
      body.imageUrl !== undefined &&
      typeof body.imageUrl !== "string"
    ) {
      return sendResponse({
        success: false,
        statusCode: 400,
        message: "The image URL must be a string or null.",
      });
    }

    const existingUser = await prisma.user.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existingUser) {
      return sendResponse({
        success: false,
        statusCode: 404,
        message: "User not found",
      });
    }

    const user = await prisma.user.update({
      where: { id },
      data: {
        name: body.name.trim(),
        ...(body.imageUrl !== undefined && {
          imageUrl:
            typeof body.imageUrl === "string" && body.imageUrl.trim()
              ? body.imageUrl.trim()
              : null,
        }),
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        imageUrl: true,
        createdAt: true,
      },
    });

    return sendResponse({
      success: true,
      statusCode: 200,
      message: "Profile updated successfully.",
      data: user,
    });
  } catch (error) {
    return sendErrorResponse(error);
  }
});

