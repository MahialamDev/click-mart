import {
  generateAccessToken,
  verifyAccessToken,
  verifyRefreshToken,
} from "@/lib/jwt";
import prisma from "@/lib/prisma";
import { cookies } from "next/headers";
import { sendErrorResponse, sendResponse, withErrorHandler } from "@/lib/api-response";

export const GET = withErrorHandler(async () => {
  try {
    const cookieStore = await cookies();

    const accessToken = cookieStore.get("accessToken")?.value;
    const refreshToken = cookieStore.get("refreshToken")?.value;

    let userId: string;
    let newAccessToken: string | null = null;

    // ==========================================
    // 1. Access Token Check
    // ==========================================

    if (accessToken) {
      const decoded = verifyAccessToken(accessToken);

      if (decoded) {
        userId = decoded.userId;
      } else {
        // Access token expired/invalid
        userId = "";
      }
    } else {
      userId = "";
    }

    // ==========================================
    // 2. Access Token invalid/expired
    //    → Refresh Token Check
    // ==========================================

    if (!userId) {
      if (!refreshToken) {
        return sendResponse({
          success: false,
          statusCode: 401,
          message: "Unauthorized",
        });
      }

      const decodedRefresh = verifyRefreshToken(refreshToken);

      if (!decodedRefresh) {
        return sendResponse({
          success: false,
          statusCode: 401,
          message: "Invalid or expired refresh token",
        });
      }

      // নতুন access token
      newAccessToken = await generateAccessToken({
        userId: decodedRefresh.userId,
        email: decodedRefresh.email,
        role: decodedRefresh.role,
      });

      userId = decodedRefresh.userId;
    }

    // ==========================================
    // 3. Database থেকে User
    // ==========================================

    const user = await prisma.user.findUnique({
      where: {
        id: userId,
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        isDemo: true,
        imageUrl: true,
        createdAt: true,
      },
    });

    if (!user) {
      return sendResponse({
        success: false,
        statusCode: 404,
        message: "User not found",
      });
    }

    // ==========================================
    // 4. Return User
    // ==========================================

    const response = sendResponse({
      success: true,
      statusCode: 200,
      message: "Current user fetched successfully.",
      data: user,
    });

    if (newAccessToken) {
      response.cookies.set("accessToken", newAccessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 15,
      });
    }

    return response;
  } catch (error) {
    return sendErrorResponse(error);
  }
});

// ok
