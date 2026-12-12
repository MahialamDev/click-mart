import { Prisma } from "@/generated/prisma/client";
import { NextResponse } from "next/server";

export type ApiResponse<T = unknown> = {
  success: boolean;
  statusCode: number;
  message: string;
  data?: T;
  meta?: unknown;
  errorDetails?: unknown;
};

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number = 400,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function sendResponse<T>(
  response: ApiResponse<T>,
): NextResponse<ApiResponse<T>> {
  return NextResponse.json(response, { status: response.statusCode });
}

export function sendErrorResponse(error: unknown): NextResponse<ApiResponse> {
  if (error instanceof ApiError) {
    const message =
      process.env.NODE_ENV === "production" && error.statusCode >= 500
        ? "An unexpected server error occurred."
        : error.message;

    return sendResponse({
      success: false,
      statusCode: error.statusCode,
      message,
      ...(process.env.NODE_ENV !== "production" && error.details !== undefined
        ? { errorDetails: error.details }
        : {}),
    });
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    const knownErrors: Record<string, { statusCode: number; message: string }> = {
      P2002: { statusCode: 409, message: "A record with this value already exists." },
      P2003: { statusCode: 400, message: "A related record could not be found." },
      P2025: { statusCode: 404, message: "The requested record was not found." },
    };
    const knownError = knownErrors[error.code];

    if (knownError) {
      return sendResponse({
        success: false,
        ...knownError,
      });
    }
  }

  if (error instanceof SyntaxError) {
    return sendResponse({
      success: false,
      statusCode: 400,
      message: "The request body must contain valid JSON.",
    });
  }

  if (error instanceof Error && error.name === "ZodError") {
    const issues = (
      error as Error & {
        issues?: Array<{ path?: unknown[]; message?: string }>;
      }
    ).issues;

    return sendResponse({
      success: false,
      statusCode: 400,
      message: "Request validation failed.",
      ...(issues
        ? {
            errorDetails: issues.map((issue) => ({
              path: issue.path,
              message: issue.message,
            })),
          }
        : {}),
    });
  }

  const isDatabaseUnavailable =
    error instanceof Error &&
    (error.name === "PrismaClientInitializationError" ||
      error.name === "PrismaClientRustPanicError");
  const statusCode = isDatabaseUnavailable ? 503 : 500;
  const message = isDatabaseUnavailable
    ? "The database is temporarily unavailable."
    : "An unexpected server error occurred.";

  if (process.env.NODE_ENV === "production") {
    console.error("API request failed.");
  } else {
    console.error("API request failed:", error);
  }

  return sendResponse({
    success: false,
    statusCode,
    message,
    ...(process.env.NODE_ENV !== "production" && error instanceof Error
      ? { errorDetails: { name: error.name, message: error.message } }
      : {}),
  });
}

export function withErrorHandler<Args extends unknown[]>(
  handler: (...args: Args) => Promise<Response>,
): (...args: Args) => Promise<Response> {
  return async (...args) => {
    try {
      return await handler(...args);
    } catch (error) {
      return sendErrorResponse(error);
    }
  };
}
