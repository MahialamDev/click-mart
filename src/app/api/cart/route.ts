import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { sendErrorResponse, sendResponse, withErrorHandler } from "@/lib/api-response";

export const POST = withErrorHandler(async (request: Request) => {
  try {
    // payload
    const { productId, quantity = 1, color } = await request.json();

    // validate cart and productid
    if (!productId) {
      return sendResponse({
        success: false,
        statusCode: 400,
        message: "Product ID is required.",
      });
    }
    if (!Number.isInteger(quantity) || quantity < 1) {
      return sendResponse({
        success: false,
        statusCode: 400,
        message: "Quantity must be a positive integer.",
      });
    }

    // if not user return
    const user = await getCurrentUser();
    if (!user) {
      return sendResponse({
        success: false,
        statusCode: 401,
        message: "Unauthorized",
      });
    }
    const userId = user?.id;

    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { stock: true },
    });
    if (!product) {
      return sendResponse({
        success: false,
        statusCode: 404,
        message: "Product not found.",
      });
    }

    // find users cart
    let cart = await prisma.cart.findUnique({
      where: {
        userId,
      },
    });

    // if user have not cart then create new cart
    if (!cart) {
      cart = await prisma.cart.create({
        data: {
          userId,
        },
      });
    }

    // find existing item
    const existingItem = await prisma.cartItem.findUnique({
      where: {
        cartId_productId: {
          cartId: cart.id,
          productId,
        },
      },
    });

    let result;

    if (existingItem) {
      if (existingItem.quantity + quantity > product.stock) {
        return sendResponse({
          success: false,
          statusCode: 409,
          message: "Requested quantity exceeds available stock.",
        });
      }

      result = await prisma.cartItem.update({
        where: {
          id: existingItem.id,
        },

        data: {
          quantity: existingItem.quantity + quantity,
          color
        },
      });
    } else {
      if (quantity > product.stock) {
        return sendResponse({
          success: false,
          statusCode: 409,
          message: "Requested quantity exceeds available stock.",
        });
      }

      result = await prisma.cartItem.create({
        data: {
          cartId: cart.id,
          productId,
          quantity,
          color
        },
      });
    }

    // Final success response
    return sendResponse({
      success: true,
      statusCode: 200,
      message: "Product added to cart successfully",
      data: result,
    });
  } catch (err) {
    return sendErrorResponse(err);
  }
});




// ==============================
// GET USER CART
// GET /api/cart
// ==============================



export const GET = withErrorHandler(async (request: Request) => {
  try {
    const guestProductIds = new URL(request.url).searchParams.getAll("guestProductId");
    if (guestProductIds.length > 0) {
      if (
        guestProductIds.length > 50 ||
        guestProductIds.some((id) => !id || id.length > 100)
      ) {
        return sendResponse({
          success: false,
          statusCode: 400,
          message: "Guest cart product IDs are invalid.",
        });
      }

      const products = await prisma.product.findMany({
        where: {
          id: { in: [...new Set(guestProductIds)] },
          OR: [
            { storeId: null },
            { store: { is: { status: "APPROVED" } } },
          ],
        },
        select: {
          id: true,
          title: true,
          price: true,
          originalPrice: true,
          sku: true,
          storeId: true,
          stock: true,
          images: {
            select: { url: true },
            orderBy: { sortOrder: "asc" },
            take: 1,
          },
        },
      });

      return sendResponse({
        success: true,
        statusCode: 200,
        message: "Guest cart products fetched successfully.",
        data: { products },
      });
    }

    // বর্তমান logged-in user
    const user = await getCurrentUser();

    if (!user) {
      return sendResponse({
        success: false,
        statusCode: 401,
        message: "Unauthorized",
      });
    }

    // শুধু Cart page-এর প্রয়োজনীয় data
    const cart = await prisma.cart.findUnique({
      where: {
        userId: user.id,
      },

      select: {
        id: true,

        items: {
          select: {
            id: true,
            quantity: true,
            color: true,
            product: {
              select: {
                id: true,
                title: true,
                price: true,
                originalPrice: true,
                sku: true,
                storeId: true,
                stock: true,

                images: {
                  select: {
                    url: true,
                  },
                  orderBy: { sortOrder: "asc" },
                  take: 1,
                },
              },
            },
          },
        },
      },
    });

    // Cart না থাকলে
    if (!cart) {
      return sendResponse({
        success: true,
        statusCode: 200,
        message: "Cart is empty",
        data: {
          items: [],
        },
      });
    }

    return sendResponse({
      success: true,
      statusCode: 200,
      message: "Cart fetched successfully",
      data: cart,
    });
  } catch (error) {
    return sendErrorResponse(error);
  }
});


export const PATCH = withErrorHandler(async (request: Request) => {
  try {
    const body = await request.json();
    const { id, quantity } = body;

    if (typeof id !== "string" || !id || !Number.isInteger(quantity) || quantity < 1) {
      return sendResponse({
        success: false,
        statusCode: 400,
        message: "A cart item ID and positive integer quantity are required.",
      });
    }

    const user = await getCurrentUser();
    if (!user) {
      return sendResponse({
        success: false,
        statusCode: 401,
        message: "Unauthorized",
      });
    }

    const cartItem = await prisma.cartItem.findFirst({
      where: {
        id,
        cart: { is: { userId: user.id } },
      },
      select: {
        id: true,
        product: { select: { stock: true } },
      },
    });

    if (!cartItem) {
      return sendResponse({
        success: false,
        statusCode: 404,
        message: "Cart item not found.",
      });
    }

    if (quantity > cartItem.product.stock) {
      return sendResponse({
        success: false,
        statusCode: 409,
        message: "Requested quantity exceeds available stock.",
      });
    }

    const updatedItem = await prisma.cartItem.update({
      where: { id: cartItem.id },
      data: { quantity },
    });

    return sendResponse({
      success: true,
      statusCode: 200,
      message: "Cart item updated.",
      data: updatedItem,
    });
  } catch (error) {
    return sendErrorResponse(error);
  }
});

export const DELETE = withErrorHandler(async (request: Request) => {
  try {
    const id = new URL(request.url).searchParams.get("id");
    if (!id) {
      return sendResponse({
        success: false,
        statusCode: 400,
        message: "Cart item ID is required.",
      });
    }

    const user = await getCurrentUser();
    if (!user) {
      return sendResponse({
        success: false,
        statusCode: 401,
        message: "Unauthorized",
      });
    }

    const cartItem = await prisma.cartItem.findFirst({
      where: {
        id,
        cart: { is: { userId: user.id } },
      },
      select: { id: true },
    });

    if (!cartItem) {
      return sendResponse({
        success: true,
        statusCode: 200,
        message: "Cart item was already removed.",
      });
    }

    await prisma.cartItem.delete({ where: { id: cartItem.id } });

    return sendResponse({
      success: true,
      statusCode: 200,
      message: "Cart item removed.",
    });
  } catch (error) {
    return sendErrorResponse(error);
  }
});