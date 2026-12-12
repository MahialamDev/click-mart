import { Prisma } from "@/generated/prisma/client";
import { ApiError } from "@/lib/api-response";

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function parseReviewComment(value: unknown): string {
  if (typeof value !== "string") {
    throw new ApiError("A comment is required.", 400);
  }

  const comment = value.trim();
  if (!comment) {
    throw new ApiError("A comment is required.", 400);
  }
  if (comment.length > 2000) {
    throw new ApiError("Comments cannot exceed 2000 characters.", 400);
  }

  return comment;
}

export function parseReviewRating(value: unknown): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 1 || value > 5) {
    throw new ApiError("Rating must be an integer from 1 to 5.", 400);
  }

  return value;
}

export function isReviewTransactionConflict(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2034"
  );
}

export async function syncProductReviewStats(
  transaction: Prisma.TransactionClient,
  productId: string,
) {
  const aggregate = await transaction.reviews.aggregate({
    where: { productId },
    _avg: { rating: true },
    _count: { _all: true },
  });

  await transaction.product.update({
    where: { id: productId },
    data: {
      rating: aggregate._avg.rating ?? 0,
      totalReviews: aggregate._count._all,
    },
  });
}
