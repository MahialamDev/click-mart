import { cookies } from "next/headers";
import { verifyRefreshToken, generateAccessToken } from "@/lib/jwt";
import { sendErrorResponse, sendResponse, withErrorHandler } from "@/lib/api-response";

export const POST = withErrorHandler(async () => {
  try {
    const cookieStore = await cookies();

    const refreshToken = cookieStore.get("refreshToken")?.value;

    // Refresh token নেই
    if (!refreshToken) {
      return sendResponse({
        success: false,
        statusCode: 401,
        message: "Refresh token not found",
      });
    }

    // Verify refresh token
    const decoded = verifyRefreshToken(refreshToken);

    // Token invalid / expired
    if (!decoded) {
      return sendResponse({
        success: false,
        statusCode: 401,
        message: "Invalid or expired refresh token",
      });
    }

    // নতুন access token
    const accessToken = await generateAccessToken({
      userId: decoded.userId,
      email: decoded.email,
      role: decoded.role,
    });

    const response = sendResponse({
      success: true,
      statusCode: 200,
      message: "Access token refreshed",
    });
    response.cookies.set("accessToken", accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 15,
    });

    return response;
  } catch (error) {
    return sendErrorResponse(error);
  }
});