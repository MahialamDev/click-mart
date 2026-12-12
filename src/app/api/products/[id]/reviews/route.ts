import { Prisma } from "@/generated/prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { ApiError, sendResponse, withErrorHandler } from "@/lib/api-response";
import prisma from "@/lib/prisma";
import {
  isRecord,
  isReviewTransactionConflict,
  parseReviewComment,
  parseReviewRating,
  syncProductReviewStats,
} from "@/lib/reviews";

type Props = {
  params: Promise<{ id: string }>;
};

export const GET = withErrorHandler(async (_request: Request, { params }: Props) => {
  const { id: productId } = await params;
  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { id: true },
  });

  if (!product) {
    throw new ApiError("Product not found.", 404);
  }

  const reviews = await prisma.reviews.findMany({
    where: { productId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      rating: true,
      comment: true,
      likes: true,
      userId: true,
      productId: true,
      createdAt: true,
      updatedAt: true,
      user: {
        select: {
          id: true,
          name: true,
          imageUrl: true,
          role: true,
          orders: {
            where: {
              status: "DELIVERED",
              items: { some: { productId } },
            },
            select: { id: true },
            take: 1,
          },
        },
      },
      replies: {
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          comment: true,
          reviewId: true,
          userId: true,
          isAdminReply: true,
          isStoreReply: true,
          createdAt: true,
          updatedAt: true,
          user: {
            select: { id: true, name: true, imageUrl: true, role: true },
          },
        },
      },
    },
  });

  const ratingBreakdown = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let ratingTotal = 0;

  for (const review of reviews) {
    if (review.rating >= 1 && review.rating <= 5) {
      ratingBreakdown[review.rating as 1 | 2 | 3 | 4 | 5] += 1;
    }
    ratingTotal += review.rating;
  }

  const data = reviews.map(({ user, ...review }) => ({
    ...review,
    isVerifiedPurchase: user?.orders.length ? user.orders.length > 0 : false,
    user: {
      id: user?.id ?? "deleted-user",
      name: user?.name ?? "Deleted user",
      imageUrl: user?.imageUrl ?? null,
      role: user?.role ?? "USER",
    },
  }));

  return sendResponse({
    success: true,
    statusCode: 200,
    message: "Product reviews fetched successfully.",
    data: {
      reviews: data,
      averageRating:
        reviews.length > 0 ? Number((ratingTotal / reviews.length).toFixed(1)) : 0,
      totalReviews: reviews.length,
      ratingBreakdown,
    },
  });
});

export const POST = withErrorHandler(async (request: Request, { params }: Props) => {
  const user = await getCurrentUser();
  if (!user) {
    throw new ApiError("Sign in to submit a review.", 401);
  }

  const { id: productId } = await params;
  const body: unknown = await request.json();
  if (!isRecord(body)) {
    throw new ApiError("A valid review payload is required.", 400);
  }

  const rating = parseReviewRating(body.rating);
  const comment = parseReviewComment(body.comment);

  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { id: true },
  });
  if (!product) {
    throw new ApiError("Product not found.", 404);
  }

  const existingReview = await prisma.reviews.findUnique({
    where: { userId_productId: { userId: user.id, productId } },
    select: { id: true },
  });
  if (existingReview) {
    throw new ApiError("You have already reviewed this product.", 409);
  }

  try {
    const review = await prisma.$transaction(
      async (transaction) => {
        const createdReview = await transaction.reviews.create({
          data: { rating, comment, userId: user.id, productId },
          include: {
            user: {
              select: { id: true, name: true, imageUrl: true, role: true },
            },
          },
        });

        await syncProductReviewStats(transaction, productId);
        return createdReview;
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );

    return sendResponse({
      success: true,
      statusCode: 201,
      message: "Your review has been submitted.",
      data: review,
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new ApiError("You have already reviewed this product.", 409);
    }
    if (isReviewTransactionConflict(error)) {
      throw new ApiError("A review changed at the same time. Please try again.", 409);
    }
    throw error;
  }
});
