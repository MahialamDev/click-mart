import { headers } from "next/headers";
import { sendResponse, withErrorHandler } from "@/lib/api-response";

export const GET = withErrorHandler(async () => {
  const headersList = await headers();

  const forwardedFor = headersList.get("x-forwarded-for");
  const realIp = headersList.get("x-real-ip");

  const ip =
    forwardedFor?.split(",")[0]?.trim() ||
    realIp ||
    "Unknown";

  return sendResponse({
    success: true,
    statusCode: 200,
    message: "Device information fetched successfully.",
    data: { ip },
  });
});