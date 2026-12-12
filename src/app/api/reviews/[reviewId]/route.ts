import { Prisma } from "@/generated/prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { ApiError, sendResponse, withErrorHandler } from "@/lib/api-response";
import prisma from "@/lib/prisma";
import {
  isReviewTransactionConflict,
  syncProductReviewStats,
} from "@/lib/reviews";

type Props = {
  params: Promise<{ reviewId: string }>;
};

export const DELETE = withErrorHandler(async (_request: Request, { params }: Props) => {
  const user = await getCurrentUser();
  if (!user) {
    throw new ApiError("Sign in to delete a review.", 401);
  }

  const { reviewId } = await params;
  const review = await prisma.reviews.findUnique({
    where: { id: reviewId },
    select: { id: true, userId: true, productId: true },
  });
  if (!review) {
    throw new ApiError("Review not found.", 404);
  }

  if (user.role !== "ADMIN" && user.id !== review.userId) {
    throw new ApiError("You are not allowed to delete this review.", 403);
  }

  try {
    await prisma.$transaction(
      async (transaction) => {
        await transaction.reviews.delete({ where: { id: review.id } });
        await syncProductReviewStats(transaction, review.productId);
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  } catch (error) {
    if (isReviewTransactionConflict(error)) {
      throw new ApiError("A review changed at the same time. Please try again.", 409);
    }
    throw error;
  }

  return sendResponse({
    success: true,
    statusCode: 200,
    message: "Review deleted successfully.",
  });
});
