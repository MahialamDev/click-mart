import { getCurrentUser } from "@/lib/auth";
import Link from "next/link";
import React, { ReactNode } from "react";

import SidebarNav from "./SidebarNav";
import MobileSideNav from "./MobileSideNav";
import { HiOutlineSparkles, HiShieldCheck } from "react-icons/hi2";
import { CgProfile } from "react-icons/cg";
import ThemeToggle from "@/components/UI/ThemeToggle";
import DashboardLogoutButton from "./DashboardLogoutButton";

type sideLink = {
  href: string;
  label: string;
  icon: "profile" | "product" | "dashboard" | "users" | "store" | "orders" | "reviews" | "settings";
};

const adminLink: sideLink[] = [
  { href: "/dashboard", label: "Overview", icon: "dashboard" },
  { href: "/dashboard/sellers", label: "All Stores & Seller Approvals", icon: "store" },
  { href: "/dashboard/products", label: "All Products", icon: "product" },
  { href: "/dashboard/orders", label: "All Orders", icon: "orders" },
  { href: "/dashboard/reviews", label: "All Reviews", icon: "reviews" },
  { href: "/dashboard/site-settings", label: "Website Customizer", icon: "settings" },
  { href: "/dashboard/settings/courier", label: "Platform Courier Settings", icon: "settings" },
  { href: "/dashboard/profile", label: "Profile", icon: "profile" },
];

const userLink: sideLink[] = [
  { href: "/dashboard", label: "Overview", icon: "dashboard" },
  { href: "/dashboard/profile", label: "Profile", icon: "profile" },
];

const sellerLink: sideLink[] = [
  { href: "/dashboard", label: "Overview", icon: "dashboard" },
  { href: "/dashboard/products", label: "My Products", icon: "product" },
  { href: "/dashboard/orders", label: "Store Orders", icon: "orders" },
  { href: "/dashboard/reviews", label: "Product Reviews", icon: "reviews" },
  { href: "/dashboard/store-profile", label: "Store Profile", icon: "store" },
  { href: "/dashboard/settings/courier", label: "Courier API Settings", icon: "settings" },
  { href: "/dashboard/profile", label: "Account Profile", icon: "profile" },
];

const Layout = async ({ children }: { children: ReactNode }) => {
  const user = await getCurrentUser();

  const renderLink: sideLink[] =
    user?.role === "ADMIN"
      ? adminLink
      : user?.role === "SELLER"
        ? sellerLink
        : userLink;

  return (
    <div className="min-h-screen bg-base-200">
      <aside className="hidden md:fixed left-0 top-0 h-screen w-64 bg-base-100 text-base-content border-r border-base-300 p-5 md:flex flex-col justify-between z-20 shadow-sm">
        {/* Top Section: Brand & Nav */}
        <div className="space-y-6">
          {/* Brand / Logo Header */}
          <div className="flex items-center justify-between px-2 py-1 border-b border-base-300 pb-4">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-xl bg-primary flex items-center justify-center text-primary-content shadow-md shadow-primary/20">
                <HiOutlineSparkles className="h-5 w-5" />
              </div>
              <div className="flex flex-col">
                <span className="text-base font-bold tracking-tight text-base-content leading-none">
                  ClickMart
                </span>
                <span className="text-[10px] text-base-content/60 font-semibold tracking-wider uppercase mt-1">
                  {user?.role === "SELLER" ? "Seller Console" : user?.role === "ADMIN" ? "Admin Console" : "Account"}
                </span>
              </div>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1">
            <SidebarNav links={renderLink} />
          </nav>
        </div>

        {/* Bottom Section: Theme Toggle, User Card & Logout */}
        <div className="space-y-4 pt-4 border-t border-base-300">
          <ThemeToggle
            showLabel
            className="btn btn-ghost btn-sm w-full justify-center gap-2 bg-base-200 text-base-content hover:bg-base-300"
          />

          {/* Compact Profile Summary */}
          <div className="flex items-center gap-3 p-2 rounded-xl bg-base-200 border border-base-300">
            <div className="relative">
              <div className="h-9 w-9 rounded-lg bg-secondary text-secondary-content border border-base-300 flex items-center justify-center font-bold text-sm">
                {user?.name ? user.name.charAt(0).toUpperCase() : "U"}
              </div>
              <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-success ring-2 ring-base-100" />
            </div>
            <div className="flex flex-col truncate flex-1">
              <span className="text-xs font-semibold text-base-content truncate">
                {user?.name || "Developer"}
              </span>
              <span className="text-[10px] text-base-content/60 flex items-center gap-1 font-medium">
                <HiShieldCheck className="text-info h-3 w-3" />
                {user?.role || "USER"}
              </span>
            </div>
          </div>

          {/* Logout Button */}
          <DashboardLogoutButton className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-semibold text-error hover:text-error-content bg-error/10 hover:bg-error border border-error/20 hover:border-transparent transition-all duration-200 shadow-2xs" />
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="md:ml-64 min-h-screen flex flex-col">
        {/* Top Navbar */}
        <div className="sticky top-0 z-10 bg-base-100/80 backdrop-blur-md border-b border-base-300 px-4 md:px-8 py-3.5 flex items-center justify-between shadow-xs">
          {/* Left: Greeting & Role Badge */}
          <div className="flex items-center gap-3">
            {/* User Avatar Placeholder / Icon */}
            <div className="hidden sm:flex h-9 w-9 items-center justify-center rounded-full bg-base-200 text-base-content ring-1 ring-base-300">
              <CgProfile className="h-5 w-5" />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:gap-2">
              <h1 className="text-sm md:text-base font-semibold text-base-content">
                Welcome back,{" "}
                <span className="text-base-content font-bold ">
                  {user?.name || "User"}
                </span>
              </h1>

              {/* Role Badge */}
              <span className="hidden md:inline-flex items-center w-max px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-wide uppercase bg-secondary text-secondary-content ring-1 ring-inset ring-secondary-content/20">
                {user?.role || "USER"}
              </span>
            </div>
          </div>

          {/* Right Action Menu: Notifications, Profile Link & Mobile Toggle */}
          <div className="flex items-center gap-2 sm:gap-4">
            {/* Notification Icon */}
            <button
              type="button"
              aria-label="View notifications"
              className="relative p-2 text-base-content/60 hover:text-base-content hover:bg-base-200 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-primary/30"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                />
              </svg>
              {/* Notification Dot */}
              <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-primary ring-2 ring-base-100" />
            </button>

            {/* Profile Quick Link */}
            <Link
              href="/dashboard/profile"
              className="hidden sm:flex items-center gap-2 p-1.5 rounded-lg text-base-content/80 hover:bg-base-200 transition-colors"
            >
              <div className="h-7 w-7 rounded-full bg-primary text-primary-content flex items-center justify-center font-semibold text-xs">
                {user?.name ? user.name.charAt(0).toUpperCase() : "U"}
              </div>
            </Link>

            {/* Mobile Navigation */}
            <div className="md:hidden border-l border-base-300 pl-2">
              <MobileSideNav links={renderLink} />
            </div>
          </div>
        </div>

        {/* Dynamic Children Content */}
        <div className="p-4 md:p-8 flex-1 ">{children}</div>
      </main>
    </div>
  );
};

export default Layout;
