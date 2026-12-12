import { requireUserRole } from "@/lib/api-auth";
import { ApiError, sendResponse, withErrorHandler } from "@/lib/api-response";
import { Prisma } from "@/generated/prisma/client";
import { encryptSecret, maskSecret } from "@/lib/crypto";
import { clearPathaoTokenCache, getCourierCredentials } from "@/lib/courier";
import prisma from "@/lib/prisma";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const secretFields = [
  "steadfastApiKey",
  "steadfastSecretKey",
  "pathaoClientId",
  "pathaoClientSecret",
  "pathaoUsername",
  "pathaoPassword",
  "pathaoStoreId",
] as const;

type SecretField = (typeof secretFields)[number];

const isSecretField = (value: unknown): value is SecretField =>
  typeof value === "string" &&
  (secretFields as readonly string[]).includes(value);

function maskedSettings(credentials: Awaited<ReturnType<typeof getCourierCredentials>>) {
  return {
    pathaoEnvironment: credentials?.pathaoEnvironment ?? "SANDBOX",
    steadfastApiKey: maskSecret(credentials?.steadfastApiKey ?? null),
    steadfastSecretKey: maskSecret(credentials?.steadfastSecretKey ?? null),
    pathaoClientId: maskSecret(credentials?.pathaoClientId ?? null),
    pathaoClientSecret: maskSecret(credentials?.pathaoClientSecret ?? null),
    pathaoUsername: maskSecret(credentials?.pathaoUsername ?? null),
    pathaoPassword: maskSecret(credentials?.pathaoPassword ?? null),
    pathaoStoreId: maskSecret(credentials?.pathaoStoreId ?? null),
  };
}

export const GET = withErrorHandler(async () => {
  const user = await requireUserRole("ADMIN", "SELLER");
  const credentials = await getCourierCredentials(user);
  return sendResponse({
    success: true,
    statusCode: 200,
    message: "Courier settings fetched successfully.",
    data: maskedSettings(credentials),
  });
});

export const PUT = withErrorHandler(async (request: Request) => {
  const user = await requireUserRole("ADMIN", "SELLER");
  const body: unknown = await request.json();
  if (!isRecord(body)) throw new ApiError("A valid courier settings payload is required.", 400);
  const pathaoEnvironment = body.pathaoEnvironment;
  if (pathaoEnvironment !== undefined && pathaoEnvironment !== "SANDBOX" && pathaoEnvironment !== "LIVE") {
    throw new ApiError("Pathao environment must be SANDBOX or LIVE.", 400);
  }

  const clearSecrets = body.clearSecrets;
  if (
    clearSecrets !== undefined &&
    (!Array.isArray(clearSecrets) ||
      clearSecrets.some((field) => !isSecretField(field)))
  ) {
    throw new ApiError("The credentials selected for removal are invalid.", 400);
  }
  const clearSet = new Set<SecretField>(
    Array.isArray(clearSecrets) ? clearSecrets.filter(isSecretField) : [],
  );

  const store =
    user.role === "SELLER"
      ? await prisma.store.findUnique({
          where: { ownerId: user.id },
          select: { id: true, status: true },
        })
      : null;
  if (user.role === "SELLER" && (!store || store.status !== "APPROVED")) {
    throw new ApiError("An approved store is required to manage courier settings.", 403);
  }

  let where: Prisma.StoreCourierConfigWhereUniqueInput;
  if (user.role === "ADMIN") {
    where = { id: "platform" };
  } else {
    if (!store) {
      throw new ApiError("An approved store is required to manage courier settings.", 403);
    }
    where = { storeId: store.id };
  }
  const existing = await prisma.storeCourierConfig.findUnique({ where });
  const encryptedValue = (field: SecretField, previous: string | null) => {
    const rawValue = body[field];
    if (clearSet.has(field)) return null;
    if (
      rawValue === undefined ||
      rawValue === null ||
      (typeof rawValue === "string" && rawValue.trim() === "")
    ) {
      return previous;
    }
    if (typeof rawValue !== "string") {
      throw new ApiError(`${field} must be a string.`, 400);
    }
    return encryptSecret(rawValue.trim());
  };
  const environment = pathaoEnvironment ?? existing?.pathaoEnvironment ?? "SANDBOX";
  const data = {
    steadfastApiKeyEncrypted: encryptedValue(
      "steadfastApiKey",
      existing?.steadfastApiKeyEncrypted ?? null,
    ),
    steadfastSecretKeyEncrypted: encryptedValue(
      "steadfastSecretKey",
      existing?.steadfastSecretKeyEncrypted ?? null,
    ),
    pathaoClientIdEncrypted: encryptedValue(
      "pathaoClientId",
      existing?.pathaoClientIdEncrypted ?? null,
    ),
    pathaoClientSecretEncrypted: encryptedValue(
      "pathaoClientSecret",
      existing?.pathaoClientSecretEncrypted ?? null,
    ),
    pathaoUsernameEncrypted: encryptedValue(
      "pathaoUsername",
      existing?.pathaoUsernameEncrypted ?? null,
    ),
    pathaoPasswordEncrypted: encryptedValue(
      "pathaoPassword",
      existing?.pathaoPasswordEncrypted ?? null,
    ),
    pathaoStoreIdEncrypted: encryptedValue(
      "pathaoStoreId",
      existing?.pathaoStoreIdEncrypted ?? null,
    ),
    pathaoEnvironment: environment,
  };

  const savedConfig = await prisma.storeCourierConfig.upsert({
    where,
    create: {
      ...(user.role === "ADMIN" ? { id: "platform" } : { storeId: store?.id }),
      ...data,
    },
    update: data,
  });
  clearPathaoTokenCache(savedConfig.id);

  const credentials = await getCourierCredentials(user);
  return sendResponse({
    success: true,
    statusCode: 200,
    message: "Courier settings saved successfully.",
    data: maskedSettings(credentials),
  });
});
