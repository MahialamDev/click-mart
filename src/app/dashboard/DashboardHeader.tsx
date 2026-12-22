"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronRight,
  LayoutDashboard,
  MessageSquareText,
  Package,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Store,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import MobileSideNav from "./MobileSideNav";

type SideLink = {
  href: string;
  label: string;
  icon:
    | "profile"
    | "product"
    | "dashboard"
    | "users"
    | "store"
    | "orders"
    | "reviews"
    | "settings";
};

interface DashboardHeaderProps {
  links: SideLink[];
  name?: string | null;
  role?: string;
  isDemo?: boolean;
}

interface HeaderPage {
  title: string;
  description: string;
  icon: LucideIcon;
}

const getHeaderPage = (pathname: string, role?: string): HeaderPage => {
  const isAdmin = role === "ADMIN";
  const isSeller = role === "SELLER";

  if (pathname === "/dashboard") {
    return {
      title: isAdmin ? "Platform Overview" : isSeller ? "Store Overview" : "Account Overview",
      description: isAdmin
        ? "Here is the latest activity across your marketplace."
        : isSeller
          ? "Here is the latest activity from your store."
          : "Manage your account and explore seller opportunities.",
      icon: LayoutDashboard,
    };
  }

  if (pathname.startsWith("/dashboard/products/add-products")) {
    return {
      title: "Product Editor",
      description: "Create a product or update your catalog details.",
      icon: Package,
    };
  }

  if (pathname.startsWith("/dashboard/products/category")) {
    return {
      title: "Product Categories",
      description: "Organize the categories used across your product catalog.",
      icon: Store,
    };
  }

  if (pathname.startsWith("/dashboard/products")) {
    return {
      title: isAdmin ? "All Products" : isSeller ? "My Products" : "Products",
      description: isSeller
        ? "Manage the products listed in your store."
        : "Browse and manage products across the marketplace.",
      icon: Package,
    };
  }

  if (pathname.startsWith("/dashboard/orders")) {
    return {
      title: isAdmin ? "All Orders" : isSeller ? "Store Orders" : "Orders",
      description: "Review order activity and fulfillment details.",
      icon: ShoppingBag,
    };
  }

  if (pathname.startsWith("/dashboard/reviews")) {
    return {
      title: isAdmin ? "Review Management" : "Product Reviews",
      description: "Keep track of customer feedback and replies.",
      icon: MessageSquareText,
    };
  }

  if (pathname.startsWith("/dashboard/sellers")) {
    return {
      title: "Stores & Seller Approvals",
      description: "Review seller applications and manage store access.",
      icon: ShieldCheck,
    };
  }

  if (pathname.startsWith("/dashboard/settings/courier")) {
    return {
      title: isAdmin ? "Platform Courier Settings" : "Courier Settings",
      description: "Configure the delivery services used for dispatch.",
      icon: Settings,
    };
  }

  if (pathname.startsWith("/dashboard/site-settings")) {
    return {
      title: "Website Customizer",
      description: "Manage your marketplace branding and public site details.",
      icon: Settings,
    };
  }

  if (pathname.startsWith("/dashboard/store-profile")) {
    return {
      title: "Store Profile",
      description: "Manage the profile customers see on your storefront.",
      icon: Store,
    };
  }

  if (pathname.startsWith("/dashboard/profile")) {
    return {
      title: "Account Profile",
      description: "Review and update your account information.",
      icon: UserRound,
    };
  }

  return {
    title: "Dashboard",
    description: "Manage your ClickMart workspace.",
    icon: LayoutDashboard,
  };
};

const roleLabel = (role?: string) => {
  if (role === "ADMIN") return "Administrator";
  if (role === "SELLER") return "Seller";
  return "Customer";
};

export default function DashboardHeader({
  links,
  name,
  role,
  isDemo = false,
}: DashboardHeaderProps) {
  const pathname = usePathname();
  const page = getHeaderPage(pathname, role);
  const PageIcon = page.icon;

  return (
    <header className="sticky top-0 z-30 border-b border-base-300 bg-base-100/90 shadow-sm backdrop-blur-xl">
      <div className="flex min-h-[76px] items-center justify-between gap-3 px-4 py-3 sm:gap-5 md:px-8">
        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
          <span className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary sm:flex">
            <PageIcon className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            {/* <div className="mb-1 flex flex-wrap items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-base-content/50 sm:gap-2">
              <span>Workspace</span>
              <ChevronRight size={12} aria-hidden="true" />
              <span className="text-base-content/70">{roleLabel(role)}</span>
              {isDemo && (
                <span className="badge badge-warning badge-xs ml-1 tracking-normal">
                  Demo · Read-only
                </span>
              )}
            </div> */}
            <h1
              key={pathname}
              aria-live="polite"
              className="truncate text-base font-bold text-base-content sm:text-lg"
            >
              {page.title}
            </h1>
            <p className="mt-0.5 hidden truncate text-xs text-base-content/60 lg:block">
              Welcome back{name ? `, ${name}` : ""}. {page.description}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <Link
            href="/dashboard/profile"
            className="hidden items-center gap-2 rounded-xl border border-base-300 bg-base-200/60 p-1.5 pr-3 transition-colors hover:bg-base-200 sm:flex"
            aria-label="View account profile"
            title="View account profile"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-content">
              {name ? name.charAt(0).toUpperCase() : "U"}
            </span>
            <span className="hidden min-w-0 md:block">
              <span className="block max-w-36 truncate text-xs font-semibold text-base-content">
                {name || "Your account"}
              </span>
              <span className="block text-[10px] text-base-content/60">
                {roleLabel(role)}
              </span>
            </span>
          </Link>

          <div className="border-l border-base-300 pl-2 md:hidden">
            <MobileSideNav links={links} />
          </div>
        </div>
      </div>
    </header>
  );
}
