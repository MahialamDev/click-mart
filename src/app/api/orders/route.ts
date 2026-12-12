import { Prisma } from "@/generated/prisma/client";
import { requireUserRole } from "@/lib/api-auth";
import { ApiError, sendResponse, withErrorHandler } from "@/lib/api-response";
import prisma from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

interface GuestOrderItem {
  productId: string;
  quantity: number;
}

interface DeliveryDetails {
  name: string;
  email: string | null;
  phone: string;
  city: string;
  fullAddress: string;
}

function parseGuestOrderItems(value: unknown): GuestOrderItem[] {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > 50) {
    throw new ApiError("Guest cart items are invalid.", 400);
  }
  return value.map((item) => {
    if (
      !isRecord(item) ||
      typeof item.productId !== "string" ||
      !item.productId ||
      item.productId.length > 100 ||
      typeof item.quantity !== "number" ||
      !Number.isSafeInteger(item.quantity) ||
      item.quantity < 1 ||
      item.quantity > 100
    ) {
      throw new ApiError("Guest cart contains an invalid product or quantity.", 400);
    }
    return { productId: item.productId, quantity: item.quantity };
  });
}

function parseGuestDelivery(value: unknown): DeliveryDetails {
  if (!isRecord(value)) {
    throw new ApiError("Guest contact and delivery details are required.", 400);
  }
  const name = typeof value.name === "string" ? value.name.trim() : "";
  const email = typeof value.email === "string" ? value.email.trim() : "";
  const phone = typeof value.phone === "string" ? value.phone.trim() : "";
  const phoneDigits = phone.replace(/\D/g, "");
  const city = typeof value.city === "string" ? value.city.trim() : "";
  const fullAddress =
    typeof value.fullAddress === "string" ? value.fullAddress.trim() : "";

  if (!name || name.length > 100) {
    throw new ApiError("Name must be between 1 and 100 characters.", 400);
  }
  if (
    !/^\+?[0-9\s().-]{6,40}$/.test(phone) ||
    phoneDigits.length < 6 ||
    phoneDigits.length > 20
  ) {
    throw new ApiError("Phone number must be valid.", 400);
  }
  if (!city || city.length > 100) {
    throw new ApiError("City must be between 1 and 100 characters.", 400);
  }
  if (!fullAddress || fullAddress.length > 300) {
    throw new ApiError("Address must be between 1 and 300 characters.", 400);
  }
  if (email && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
    throw new ApiError("Email address must be valid.", 400);
  }
  return { name, email: email || null, phone, city, fullAddress };
}

export const GET = withErrorHandler(async () => {
  const user = await requireUserRole("ADMIN", "SELLER");
  let where: Prisma.OrderWhereInput = {};
  if (user.role === "SELLER") {
    const store = await prisma.store.findUnique({
      where: { ownerId: user.id },
      select: { id: true, status: true },
    });
    if (!store || store.status !== "APPROVED") {
      throw new ApiError("An approved store is required to manage orders.", 403);
    }
    where = { storeId: store.id };
  }

  const orders = await prisma.order.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      user: { select: { id: true, name: true, email: true } },
      address: true,
      store: { select: { id: true, name: true, slug: true } },
      items: {
        include: {
          product: {
            select: {
              id: true,
              title: true,
              sku: true,
              images: { orderBy: { sortOrder: "asc" }, take: 1 },
            },
          },
        },
      },
    },
  });

  return sendResponse({
    success: true,
    statusCode: 200,
    message: "Orders fetched successfully.",
    data: orders,
  });
});

export const POST = withErrorHandler(async (request: Request) => {
  const body: unknown = await request.json();
  if (!isRecord(body)) throw new ApiError("A valid order is required.", 400);
  const sessionUser = await getCurrentUser();
  const user = body.guestCheckout === true ? null : sessionUser;

  const paymentMethod =
    body.paymentMethod === "ONLINE" ? "ONLINE" : body.paymentMethod === "COD" ? "COD" : null;
  if (!paymentMethod) {
    throw new ApiError("Payment method must be COD or ONLINE.", 400);
  }
  const guestItems = parseGuestOrderItems(body.guestItems);
  const coupon = body.coupon;
  if (coupon !== undefined && coupon !== null && coupon !== "ELECT10") {
    throw new ApiError("The submitted coupon is not valid.", 400);
  }

  let addressId: string | null = null;
  let delivery: DeliveryDetails;
  if (user) {
    if (typeof body.addressId !== "string") {
      throw new ApiError("Select one of your saved addresses.", 400);
    }
    const address = await prisma.address.findFirst({
      where: { id: body.addressId, userId: user.id },
    });
    if (!address) throw new ApiError("Select one of your saved addresses.", 400);
    addressId = address.id;
    delivery = {
      name: address.name,
      email: user.email,
      phone: address.phone,
      city: address.city,
      fullAddress: address.fullAddres,
    };
  } else {
    delivery = parseGuestDelivery(body.guestDelivery);
  }
  const deliveryZone = delivery.city.toLowerCase().includes("dhaka") ? "inside" : "outside";

  const orders = await prisma.$transaction(
    async (transaction) => {
      const accountItems = user
        ? await transaction.cartItem.findMany({
            where: { cart: { is: { userId: user.id } } },
            select: { productId: true, quantity: true },
          })
        : [];
      const requestedQuantities = new Map<string, number>();
      for (const item of [...accountItems, ...guestItems]) {
        requestedQuantities.set(
          item.productId,
          (requestedQuantities.get(item.productId) ?? 0) + item.quantity,
        );
      }
      if (requestedQuantities.size === 0) {
        throw new ApiError("Your cart is empty.", 400);
      }

      const products = await transaction.product.findMany({
        where: { id: { in: [...requestedQuantities.keys()] } },
        select: {
          id: true,
          title: true,
          price: true,
          costPrice: true,
          stock: true,
          storeId: true,
          store: { select: { status: true } },
        },
      });
      const productById = new Map(products.map((product) => [product.id, product]));
      if (productById.size !== requestedQuantities.size) {
        throw new ApiError("A product in your cart is no longer available.", 409);
      }

      const groups = new Map<
        string,
        Array<{ productId: string; quantity: number; product: (typeof products)[number] }>
      >();
      for (const [productId, quantity] of requestedQuantities) {
        const product = productById.get(productId);
        if (!product) throw new ApiError("A product in your cart is no longer available.", 409);
        if (product.storeId && product.store?.status !== "APPROVED") {
          throw new ApiError(
            `${product.title} is currently unavailable for purchase.`,
            409,
          );
        }
        if (product.stock < quantity) {
          throw new ApiError(
            `Not enough stock is available for ${product.title}.`,
            409,
          );
        }
        const key = product.storeId ?? "platform";
        groups.set(key, [...(groups.get(key) ?? []), { productId, quantity, product }]);
      }

      const deliveryCharge = deliveryZone === "inside" ? 70 : 130;
      const createdOrders = [];
      for (const [storeKey, items] of groups) {
        const subtotal = items.reduce(
          (sum, item) => sum + item.product.price * item.quantity,
          0,
        );
        const discount =
          coupon === "ELECT10" ? Math.round(subtotal * 0.1) : 0;
        const createdOrder = await transaction.order.create({
          data: {
            userId: user?.id ?? null,
            addressId,
            customerName: delivery.name,
            customerEmail: delivery.email,
            customerPhone: delivery.phone,
            shippingCity: delivery.city,
            shippingAddress: delivery.fullAddress,
            storeId: storeKey === "platform" ? null : storeKey,
            subtotal,
            deliveryCharge,
            discount,
            totalAmount: subtotal + deliveryCharge - discount,
            paymentMethod,
            items: {
              create: items.map((item) => ({
                productId: item.productId,
                quantity: item.quantity,
                price: item.product.price,
                costPrice: item.product.costPrice ?? 0,
              })),
            },
          },
          include: { items: true },
        });
        createdOrders.push(createdOrder);

        for (const item of items) {
          const inventory = await transaction.product.updateMany({
            where: { id: item.product.id, stock: { gte: item.quantity } },
            data: {
              stock: { decrement: item.quantity },
              totalSold: { increment: item.quantity },
            },
          });
          if (inventory.count !== 1) {
            throw new ApiError(
              `Stock changed while placing your order for ${item.product.title}. Please try again.`,
              409,
            );
          }
        }
      }

      if (user) {
        await transaction.cartItem.deleteMany({
          where: { cart: { is: { userId: user.id } } },
        });
      }
      return createdOrders;
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  ).catch((error: unknown) => {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2034"
    ) {
      throw new ApiError(
        "Inventory changed while placing your order. Please try again.",
        409,
      );
    }
    throw error;
  });

  return sendResponse({
    success: true,
    statusCode: 201,
    message: "Your orders have been placed.",
    data: orders,
  });
});
