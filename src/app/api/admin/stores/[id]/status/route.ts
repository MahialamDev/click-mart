import { getCurrentUser } from "@/lib/auth";
import { ApiError, sendResponse, withErrorHandler } from "@/lib/api-response";
import prisma from "@/lib/prisma";

type Props = {
  params: Promise<{ id: string }>;
};

type ReviewStatus = "APPROVED" | "REJECTED" | "SUSPENDED";

const isReviewStatus = (value: unknown): value is ReviewStatus =>
  value === "APPROVED" || value === "REJECTED" || value === "SUSPENDED";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export const PATCH = withErrorHandler(
  async (request: Request, { params }: Props) => {
    const user = await getCurrentUser();
    if (!user) {
      throw new ApiError("Sign in as an administrator to review stores.", 401);
    }
    if (user.role !== "ADMIN") {
      throw new ApiError("Only administrators can change store status.", 403);
    }

    const body: unknown = await request.json();
    if (!isRecord(body)) {
      throw new ApiError(
        "Status must be APPROVED, REJECTED, or SUSPENDED.",
        400,
      );
    }
    const status = body.status;
    if (!isReviewStatus(status)) {
      throw new ApiError(
        "Status must be APPROVED, REJECTED, or SUSPENDED.",
        400,
      );
    }

    const { id } = await params;
    const store = await prisma.store.findUnique({
      where: { id },
      select: { id: true, ownerId: true, status: true },
    });
    if (!store) {
      throw new ApiError("Store application not found.", 404);
    }

    const updatedStore = await prisma.$transaction(async (transaction) => {
      const updated = await transaction.store.update({
        where: { id: store.id },
        data: { status },
        select: {
          id: true,
          name: true,
          slug: true,
          status: true,
          ownerId: true,
          updatedAt: true,
        },
      });

      if (status === "APPROVED") {
        await transaction.user.update({
          where: { id: store.ownerId },
          data: { role: "SELLER" },
        });
      } else if (store.status === "APPROVED") {
        await transaction.user.updateMany({
          where: { id: store.ownerId, role: "SELLER" },
          data: { role: "USER" },
        });
      }

      return updated;
    });

    return sendResponse({
      success: true,
      statusCode: 200,
      message: `Store ${status.toLowerCase()}.`,
      data: updatedStore,
    });
  },
);
