import { requireUserRole } from "@/lib/api-auth";
import { ApiError, sendResponse, withErrorHandler } from "@/lib/api-response";
import prisma from "@/lib/prisma";
import { defaultSiteSettings, type SiteSettingsValues } from "@/types/site-settings";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function nullableText(
  body: Record<string, unknown>,
  key: keyof SiteSettingsValues,
  maxLength: number,
): string | null {
  const value = body[key];
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string") {
    throw new ApiError(`${key} must be a string.`, 400);
  }
  const trimmed = value.trim();
  if (trimmed.length > maxLength) {
    throw new ApiError(`${key} must be no longer than ${maxLength} characters.`, 400);
  }
  return trimmed || null;
}

function secureUrl(value: string | null, field: string): string | null {
  if (!value) return null;
  try {
    if (new URL(value).protocol !== "https:") throw new Error("Invalid protocol");
  } catch {
    throw new ApiError(`${field} must be a valid HTTPS URL.`, 400);
  }
  return value;
}

export const GET = withErrorHandler(async () => {
  await requireUserRole("ADMIN");
  const settings = await prisma.siteSettings.findUnique({
    where: { id: "default" },
  });
  return sendResponse({
    success: true,
    statusCode: 200,
    message: "Website settings fetched successfully.",
    data: settings ?? defaultSiteSettings,
  });
});

export const PUT = withErrorHandler(async (request: Request) => {
  await requireUserRole("ADMIN");
  const body: unknown = await request.json();
  if (!isRecord(body)) {
    throw new ApiError("A valid website settings payload is required.", 400);
  }

  const siteName = nullableText(body, "siteName", 80);
  if (!siteName) throw new ApiError("Website name is required.", 400);

  const siteLogo = secureUrl(nullableText(body, "siteLogo", 2048), "Logo");
  const heroBannerUrl = secureUrl(
    nullableText(body, "heroBannerUrl", 2048),
    "Hero banner",
  );
  const facebookUrl = secureUrl(
    nullableText(body, "facebookUrl", 2048),
    "Facebook URL",
  );
  const contactEmail = nullableText(body, "contactEmail", 254);
  if (contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) {
    throw new ApiError("Contact email must be valid.", 400);
  }
  const contactPhone = nullableText(body, "contactPhone", 40);
  const whatsappNumber = nullableText(body, "whatsappNumber", 40);
  if (
    (contactPhone && !/^\+?[0-9\s().-]{6,40}$/.test(contactPhone)) ||
    (whatsappNumber && !/^\+?[0-9\s().-]{6,40}$/.test(whatsappNumber))
  ) {
    throw new ApiError("Phone numbers may contain only digits and common separators.", 400);
  }

  const data = {
    siteName,
    siteLogo,
    tagline: nullableText(body, "tagline", 180),
    heroBannerUrl,
    heroTitle: nullableText(body, "heroTitle", 160),
    heroSubtitle: nullableText(body, "heroSubtitle", 500),
    contactEmail,
    contactPhone,
    address: nullableText(body, "address", 500),
    facebookUrl,
    whatsappNumber,
  } satisfies SiteSettingsValues;

  const settings = await prisma.siteSettings.upsert({
    where: { id: "default" },
    create: { id: "default", ...data },
    update: data,
  });

  return sendResponse({
    success: true,
    statusCode: 200,
    message: "Website settings saved successfully.",
    data: settings,
  });
});
