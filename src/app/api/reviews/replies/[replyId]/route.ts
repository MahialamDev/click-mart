import { getCurrentUser } from "@/lib/auth";
import { ApiError, sendResponse, withErrorHandler } from "@/lib/api-response";
import prisma from "@/lib/prisma";

type Props = {
  params: Promise<{ replyId: string }>;
};

export const DELETE = withErrorHandler(async (_request: Request, { params }: Props) => {
  const user = await getCurrentUser();
  if (!user) {
    throw new ApiError("Sign in to delete a reply.", 401);
  }

  const { replyId } = await params;
  const reply = await prisma.reviewReply.findUnique({
    where: { id: replyId },
    select: { id: true, userId: true },
  });
  if (!reply) {
    throw new ApiError("Reply not found.", 404);
  }

  if (user.role !== "ADMIN" && user.id !== reply.userId) {
    throw new ApiError("You are not allowed to delete this reply.", 403);
  }

  await prisma.reviewReply.delete({ where: { id: reply.id } });

  return sendResponse({
    success: true,
    statusCode: 200,
    message: "Reply deleted successfully.",
  });
});
