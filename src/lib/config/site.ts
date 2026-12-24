export type NavLink = { href: string; label: string };

/**
 * Single source of truth for brand, navigation and contact details.
 * Contact / social / newsletter values come from environment variables, and
 * any section whose value is missing is simply not rendered (no placeholders).
 *
 * NOTE: NEXT_PUBLIC_* variables must be referenced statically like below,
 * otherwise Next.js will not inline them into the client bundle.
 */
export const siteConfig = {
  name: "ClickMart",
  brand: { first: "Click", second: "Mart" },
  description:
    "Your trusted destination for premium electronics, smart gadgets, wireless gear, and accessories.",
  contact: {
    phone: process.env.NEXT_PUBLIC_SUPPORT_PHONE,
    email: process.env.NEXT_PUBLIC_SUPPORT_EMAIL,
    address: process.env.NEXT_PUBLIC_STORE_ADDRESS,
  },
  social: {
    facebook: process.env.NEXT_PUBLIC_FACEBOOK_URL,
    twitter: process.env.NEXT_PUBLIC_TWITTER_URL,
    instagram: process.env.NEXT_PUBLIC_INSTAGRAM_URL,
    linkedin: process.env.NEXT_PUBLIC_LINKEDIN_URL,
  },
  /** POST { email } endpoint. The newsletter block is hidden when unset. */
  newsletterEndpoint: process.env.NEXT_PUBLIC_NEWSLETTER_ENDPOINT,
  /** Where the header search sends the user: /products?search=<query> */
  search: { path: "/products", param: "search" },
};

export const navLinks: NavLink[] = [
  { href: "/", label: "Home" },
  { href: "/products", label: "All Products" },
  { href: "/categories", label: "Categories" },
  { href: "/store", label: "Stores" },
  { href: "/hot-deals", label: "Hot Deals" },
  { href: "/become-a-seller", label: "Become a Seller" },
  { href: "/contact", label: "Contact Us" },
];

export const footerLinks: Record<"shop" | "support" | "legal", NavLink[]> = {
  shop: [
    { href: "/", label: "Home" },
    { href: "/products", label: "All Products" },
    { href: "/categories", label: "Shop by Categories" },
    { href: "/store", label: "Stores" },
    { href: "/hot-deals", label: "Hot Deals & Flash Sale" },
    { href: "/become-a-seller", label: "Become a Seller" },
    { href: "/cart", label: "Shopping Cart" },
  ],
  support: [
    { href: "/contact", label: "Contact Us" },
    { href: "/shipping-policy", label: "Shipping & Delivery" },
    { href: "/return-policy", label: "Return Policy" },
    { href: "/privacy-policy", label: "Privacy Policy" },
    { href: "/terms", label: "Terms of Service" },
  ],
  legal: [
    { href: "/privacy-policy", label: "Privacy Policy" },
    { href: "/terms", label: "Terms of Service" },
  ],
};

/** Routes that render their own layout (no storefront header / footer). */
const hiddenRoutes = ["/dashboard"];

export function isHiddenRoute(pathname: string | null): boolean {
  if (!pathname) return false;
  return hiddenRoutes.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );
}

export function isActivePath(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function telHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}