import { sendResponse, withErrorHandler } from "@/lib/api-response";

export const GET = withErrorHandler(async () => {
  return sendResponse({
    success: true,
    statusCode: 200,
    message: "API is available.",
  });
});


