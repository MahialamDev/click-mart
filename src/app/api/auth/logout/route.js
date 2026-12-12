import { cookies } from "next/headers";
import { sendErrorResponse, sendResponse, withErrorHandler } from "@/lib/api-response";

export const POST = withErrorHandler(async () => {
  try {
    const cookieStore = await cookies();

    // =========================
    // Own JWT Authentication
    // =========================

    cookieStore.delete("accessToken");
    cookieStore.delete("refreshToken");

    // =========================
    // NextAuth Cookies
    // =========================

    cookieStore.delete("next-auth.session-token");
    cookieStore.delete("__Secure-next-auth.session-token");

    cookieStore.delete("next-auth.callback-url");
    cookieStore.delete("__Secure-next-auth.callback-url");

    cookieStore.delete("next-auth.csrf-token");
    cookieStore.delete("__Host-next-auth.csrf-token");

    return sendResponse({
      success: true,
      statusCode: 200,
      message: "Logged out successfully",
    });
  } catch (error) {
    return sendErrorResponse(error);
  }
});