import prisma from "@/lib/prisma";
import { sendErrorResponse, sendResponse, withErrorHandler } from "@/lib/api-response";

type Props = {
  params: Promise<{ id: string }>;
};

// get single product
export const GET = withErrorHandler(async (
  request: Request,
  { params }: Props,
) => {
  try {
    const { id } = await params;

    const product = await prisma.product.findUnique({
      where: {
        id,
      },
       include: {
      category: true,

      images: true,
      colors: true,
      features: true,

      reviews: {
        include: {
          user: {
            select: {
              id: true,
              name: true,
              imageUrl: true,
            },
          },
        },

        orderBy: {
          createdAt: "desc",
        },

        take: 1,
      },
    },
    });

    // Product পাওয়া যায়নি
    if (!product) {
      return sendResponse({
        success: false,
        statusCode: 404,
        message: "Product not found",
      });
    }

    return sendResponse({
      success: true,
      statusCode: 200,
      message: "Product fetched successfully.",
      data: product,
    });
  } catch (err) {
    return sendErrorResponse(err);
  }
});