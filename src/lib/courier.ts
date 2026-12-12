import { decryptSecret } from "@/lib/crypto";
import { ApiError } from "@/lib/api-response";
import prisma from "@/lib/prisma";

export interface CourierSettingsView {
  pathaoEnvironment: "SANDBOX" | "LIVE";
  steadfastApiKey: string | null;
  steadfastSecretKey: string | null;
  pathaoClientId: string | null;
  pathaoClientSecret: string | null;
  pathaoUsername: string | null;
  pathaoPassword: string | null;
  pathaoStoreId: string | null;
}

export interface CourierCredentials {
  id: string;
  storeId: string | null;
  pathaoEnvironment: "SANDBOX" | "LIVE";
  steadfastApiKey: string | null;
  steadfastSecretKey: string | null;
  pathaoClientId: string | null;
  pathaoClientSecret: string | null;
  pathaoUsername: string | null;
  pathaoPassword: string | null;
  pathaoStoreId: string | null;
}

export async function getCourierCredentials(user: {
  id: string;
  role: string;
}): Promise<CourierCredentials | null> {
  const config =
    user.role === "ADMIN"
      ? await prisma.storeCourierConfig.findUnique({ where: { id: "platform" } })
      : await (async () => {
          const store = await prisma.store.findUnique({
            where: { ownerId: user.id },
            select: { id: true, status: true },
          });
          if (!store || store.status !== "APPROVED") {
            throw new ApiError(
              "An approved store is required to manage courier settings.",
              403,
            );
          }
          return prisma.storeCourierConfig.findUnique({
            where: { storeId: store.id },
          });
        })();

  if (!config) return null;
  const decrypt = (value: string | null) =>
    value ? decryptSecret(value) : null;

  return {
    id: config.id,
    storeId: config.storeId,
    pathaoEnvironment: config.pathaoEnvironment,
    steadfastApiKey: decrypt(config.steadfastApiKeyEncrypted),
    steadfastSecretKey: decrypt(config.steadfastSecretKeyEncrypted),
    pathaoClientId: decrypt(config.pathaoClientIdEncrypted),
    pathaoClientSecret: decrypt(config.pathaoClientSecretEncrypted),
    pathaoUsername: decrypt(config.pathaoUsernameEncrypted),
    pathaoPassword: decrypt(config.pathaoPasswordEncrypted),
    pathaoStoreId: decrypt(config.pathaoStoreIdEncrypted),
  };
}

const pathaoTokens = new Map<string, { token: string; expiresAt: number }>();

export async function getPathaoAccessToken(
  credentials: CourierCredentials,
): Promise<string> {
  const clientId = credentials.pathaoClientId;
  const clientSecret = credentials.pathaoClientSecret;
  const username = credentials.pathaoUsername;
  const password = credentials.pathaoPassword;
  if (!clientId || !clientSecret || !username || !password) {
    throw new ApiError("Complete Pathao credentials must be saved first.", 409);
  }

  const cacheKey = `${credentials.id}:${credentials.pathaoEnvironment}`;
  const cached = pathaoTokens.get(cacheKey);
  if (cached && cached.expiresAt > Date.now() + 60_000) {
    return cached.token;
  }

  const baseUrl = getPathaoBaseUrl(credentials.pathaoEnvironment);
  let response: Response;
  try {
    response = await fetch(`${baseUrl}/aladdin/api/v1/issue-token`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: "password",
        username,
        password,
      }),
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new ApiError("Pathao authentication service is unavailable.", 502);
  }

  if (!response.ok) {
    throw new ApiError("Pathao rejected the saved credentials.", 502);
  }
  const payload: unknown = await response.json();
  if (
    typeof payload !== "object" ||
    payload === null ||
    !("access_token" in payload) ||
    typeof payload.access_token !== "string"
  ) {
    throw new ApiError("Pathao returned an invalid authentication response.", 502);
  }
  const expiresIn =
    "expires_in" in payload && typeof payload.expires_in === "number"
      ? payload.expires_in
      : 3600;
  pathaoTokens.set(cacheKey, {
    token: payload.access_token,
    expiresAt: Date.now() + Math.max(60, expiresIn - 60) * 1000,
  });
  return payload.access_token;
}

export async function pathaoRequest(
  credentials: CourierCredentials,
  path: string,
  init: RequestInit = {},
): Promise<unknown> {
  const token = await getPathaoAccessToken(credentials);
  let response: Response;
  try {
    response = await fetch(`${getPathaoBaseUrl(credentials.pathaoEnvironment)}${path}`, {
      ...init,
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...init.headers,
      },
      signal: init.signal ?? AbortSignal.timeout(15_000),
    });
  } catch {
    throw new ApiError("Pathao service is unavailable.", 502);
  }
  if (!response.ok) {
    throw new ApiError("Pathao rejected the request. Check the credentials and settings.", 502);
  }
  return response.json();
}

export function clearPathaoTokenCache(configId: string) {
  for (const key of pathaoTokens.keys()) {
    if (key.startsWith(`${configId}:`)) pathaoTokens.delete(key);
  }
}

export function getPathaoBaseUrl(environment: "SANDBOX" | "LIVE"): string {
  return environment === "LIVE"
    ? "https://api-hermes.pathao.com"
    : "https://courier-api-sandbox.pathao.com";
}
