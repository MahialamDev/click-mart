import { getCurrentUser } from "@/lib/auth";
import { ApiError, sendResponse, withErrorHandler } from "@/lib/api-response";
import prisma from "@/lib/prisma";
import { isRecord, parseReviewComment } from "@/lib/reviews";

type Props = {
  params: Promise<{ reviewId: string }>;
};

export const POST = withErrorHandler(async (request: Request, { params }: Props) => {
  const user = await getCurrentUser();
  if (!user) {
    throw new ApiError("Sign in to reply to a review.", 401);
  }
  if (user.role !== "ADMIN" && user.role !== "SELLER") {
    throw new ApiError("Only store owners and administrators can post official replies.", 403);
  }

  const { reviewId } = await params;
  const body: unknown = await request.json();
  if (!isRecord(body)) {
    throw new ApiError("A valid reply payload is required.", 400);
  }

  const comment = parseReviewComment(body.comment);
  const review = await prisma.reviews.findUnique({
    where: { id: reviewId },
    select: {
      id: true,
      product: {
        select: {
          store: {
            select: { ownerId: true, status: true },
          },
        },
      },
    },
  });
  if (!review) {
    throw new ApiError("Review not found.", 404);
  }
  const store = review.product.store;
  if (
    user.role === "SELLER" &&
    (!store || store.ownerId !== user.id || store.status !== "APPROVED")
  ) {
    throw new ApiError(
      "Sellers can reply only to reviews on their approved store's products.",
      403,
    );
  }

  const reply = await prisma.reviewReply.create({
    data: {
      comment,
      reviewId,
      userId: user.id,
      isAdminReply: user.role === "ADMIN",
      isStoreReply: user.role === "SELLER",
    },
    include: {
      user: {
        select: { id: true, name: true, imageUrl: true, role: true },
      },
    },
  });

  return sendResponse({
    success: true,
    statusCode: 201,
    message: "Your reply has been posted.",
    data: reply,
  });
});
