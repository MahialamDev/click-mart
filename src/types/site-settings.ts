export interface SiteSettingsValues {
  siteName: string;
  siteLogo: string | null;
  tagline: string | null;
  heroBannerUrl: string | null;
  heroTitle: string | null;
  heroSubtitle: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  address: string | null;
  facebookUrl: string | null;
  whatsappNumber: string | null;
}

export const defaultSiteSettings: SiteSettingsValues = {
  siteName: "ClickMart",
  siteLogo: null,
  tagline: null,
  heroBannerUrl: null,
  heroTitle: null,
  heroSubtitle: null,
  contactEmail: null,
  contactPhone: null,
  address: null,
  facebookUrl: null,
  whatsappNumber: null,
};
