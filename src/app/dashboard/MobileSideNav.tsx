"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Menu,
  X,
  Home,
  User,
  Package,
  LayoutDashboard,
  Users,
  Store,
  ShoppingBag,
  MessageSquareText,
  Settings,
} from "lucide-react";
import { usePathname } from "next/navigation";
import ThemeToggle from "@/components/UI/ThemeToggle";
import DashboardLogoutButton from "./DashboardLogoutButton";

type SideLink = {
  href: string;
  label: string;
  icon: "profile" | "product" | "dashboard" | "users" | "store" | "orders" | "reviews" | "settings";
};

const iconMap = {
  dashboard: LayoutDashboard,
  product: Package,
  users: Users,
  profile: User,
  store: Store,
  orders: ShoppingBag,
  reviews: MessageSquareText,
  settings: Settings,
};

interface MobileSideNavProps {
  links: SideLink[];
}

const MobileSideNav = ({ links }: MobileSideNavProps) => {
  const [showNav, setShowNav] = useState(false);
  const pathName = usePathname()

  return (
    <>
      {/* Menu Button */}
      <button
        type="button"
        onClick={() => setShowNav(true)}
        className="md:hidden p-2 rounded-xl text-base-content hover:bg-base-200 transition-colors"
        aria-label="Open menu"
      >
        <Menu size={24} />
      </button>

      {/* Overlay */}
      {showNav && (
        <div
          onClick={() => setShowNav(false)}
          className="fixed h-screen inset-0 bg-base-content/50 backdrop-blur-xs z-40 md:hidden transition-opacity"
        />
      )}

      {/* Mobile Sidebar */}
      <aside
        className={`fixed top-0 left-0 h-screen w-[75%] max-w-72 bg-base-100 text-base-content z-50 shadow-2xl flex flex-col justify-between
        transform transition-transform duration-300 ease-in-out md:hidden
        ${showNav ? "translate-x-0" : "-translate-x-full"}`}
      >
        {/* Top Content */}
        <div>
          {/* Header */}
          <div className="flex items-center justify-between p-5 border-b border-base-300">
            <h2 className="text-xl font-bold text-base-content tracking-tight">
              Dashboard
            </h2>

            <button
              type="button"
              onClick={() => setShowNav(false)}
              className="p-1.5 text-base-content/60 hover:text-base-content rounded-lg hover:bg-base-200 transition-colors"
              aria-label="Close menu"
            >
              <X size={22} />
            </button>
          </div>

          {/* Quick Nav Options (Home & Theme Toggle) */}
          <div className="p-4 grid grid-cols-2 gap-2 border-b border-base-300">
            {/* Go to Home */}
            <Link
              href="/"
              onClick={() => setShowNav(false)}
              className="flex items-center justify-center gap-2 py-2 px-3 bg-base-200 hover:bg-base-300 text-base-content text-xs font-semibold rounded-xl transition-colors"
            >
              <Home size={15} />
              <span>Home</span>
            </Link>

            <ThemeToggle
              showLabel
              className="btn btn-ghost btn-sm w-full justify-center gap-2 bg-base-200 text-base-content hover:bg-base-300"
            />
          </div>

          {/* Links Nav */}
          <nav className="p-4 space-y-1">
            <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-base-content/60 mb-2">
              Menu Navigation
            </p>
            {links.map((link) => {
              const IconComponent = iconMap[link.icon] || LayoutDashboard;
              const isActive = link.href === '/dashboard' 
                              ? pathName === '/dashboard' : pathName.startsWith(link.href)
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setShowNav(false)}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all ${
                    isActive
                      ? "bg-primary text-primary-content"
                      : "text-base-content/80 hover:text-base-content hover:bg-base-200"
                  }`}
                >
                  <IconComponent size={18} className={isActive ? "" : "text-base-content/60"} />
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom Section (Log Out) */}
        <div className="p-4 border-t border-base-300">
          <DashboardLogoutButton
            onStart={() => setShowNav(false)}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-error/10 text-error hover:bg-error/20 font-semibold text-sm transition-colors border border-error/20"
          />
        </div>
      </aside>
    </>
  );
};

export default MobileSideNav;