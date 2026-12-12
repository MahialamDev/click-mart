import { sendResponse, withErrorHandler } from "@/lib/api-response";
import prisma from "@/lib/prisma";
import { defaultSiteSettings } from "@/types/site-settings";

export const GET = withErrorHandler(async () => {
  const settings = await prisma.siteSettings.findUnique({
    where: { id: "default" },
    select: {
      siteName: true,
      siteLogo: true,
      tagline: true,
      heroBannerUrl: true,
      heroTitle: true,
      heroSubtitle: true,
      contactEmail: true,
      contactPhone: true,
      address: true,
      facebookUrl: true,
      whatsappNumber: true,
    },
  });

  return sendResponse({
    success: true,
    statusCode: 200,
    message: "Website settings fetched successfully.",
    data: settings ?? defaultSiteSettings,
  });
});
