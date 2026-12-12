import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { getCurrentUser } from "@/lib/auth";
import { sendErrorResponse, sendResponse, withErrorHandler } from "@/lib/api-response";

export const GET = withErrorHandler(async () => {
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

    const users = await prisma.user.findMany({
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

    return sendResponse({
      success: true,
      statusCode: 200,
      message: "Users fetched successfully.",
      data: users,
    });
  } catch (error) {
    return sendErrorResponse(error);
  }
});

// post user
export const POST = withErrorHandler(async (request: Request) => {
  try {
    const body = await request.json();
    const existingUser = await prisma.user.findUnique({
      where: {
        email: body.email,
      },
    });

    // If user already exists, return a 409 Conflict response
    if (existingUser) {
      return sendResponse({
        success: false,
        statusCode: 409,
        message: "User already exists",
      });
    }
    // If user does not exist, create a new user
    const hashedPassword = await bcrypt.hash(body.password, 10);
    const newUser = await prisma.user.create({
      data: {
        name: body.name,
        email: body.email,
        password: hashedPassword,
        imageUrl: body.imageUrl,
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

    // Return a success response with the newly created user
    return sendResponse({
      success: true,
      statusCode: 201,
      message: "User created successfully.",
      data: newUser,
    });
  } catch (err) {
    return sendErrorResponse(err);
  }
});
