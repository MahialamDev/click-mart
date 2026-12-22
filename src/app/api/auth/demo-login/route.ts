import { generateAccessToken, generateRefreshToken } from "@/lib/jwt";
import prisma from "@/lib/prisma";
import { sendResponse, withErrorHandler } from "@/lib/api-response";

const demoRoles = ["ADMIN", "SELLER", "USER"] as const;

export const POST = withErrorHandler(async (request: Request) => {
  const body: unknown = await request.json();
  const requestedRole =
    typeof body === "object" && body !== null && "role" in body
      ? body.role
      : undefined;
  const role = demoRoles.find((demoRole) => demoRole === requestedRole);

  if (!role) {
    return sendResponse({
      success: false,
      statusCode: 400,
      message: "Choose a valid demo account.",
    });
  }

  const user = await prisma.user.findFirst({
    where: { role, isDemo: true },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      imageUrl: true,
      createdAt: true,
    },
  });

  if (!user) {
    return sendResponse({
      success: false,
      statusCode: 503,
      message: "This demo account is currently unavailable.",
    });
  }

  const tokenData = {
    userId: user.id,
    email: user.email,
    role: user.role,
  };
  const accessToken = await generateAccessToken(tokenData);
  const refreshToken = await generateRefreshToken(tokenData);
  const response = sendResponse({
    success: true,
    statusCode: 200,
    message: "Demo login successful.",
    data: user,
  });

  response.cookies.set("accessToken", accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 15,
    path: "/",
  });
  response.cookies.set("refreshToken", refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 7,
    path: "/",
  });

  return response;
});
