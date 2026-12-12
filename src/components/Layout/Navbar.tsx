"use client";

import { useCallback } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-hot-toast";
import {
  ChevronDown,
  LayoutGrid,
  LogOut,
  PhoneCall,
  ShoppingCart,
  User,
} from "lucide-react";
import { MdDashboard } from "react-icons/md";

import { RootState } from "@/redux/store";
import { logout } from "@/redux/features/auth/authSlice";
import { logoutUser } from "@/lib/client-auth";

import {
  isActivePath,
  isHiddenRoute,
  navLinks,
  siteConfig,
  telHref,
} from "@/lib/config/site";
import ThemeToggle from "@/components/UI/ThemeToggle";
import Logo from "@/components/UI/Logo";
import SearchForm from "@/components/UI/SearchForm";
import UserAvatar from "@/components/UI/UserAvatar";
import MobileNavbar from "./MobileNavbar";
import { useCartCount } from "@/Hooks/useCartCount";
import { useSiteSettings } from "@/Provider/SiteSettingsProvider";

// Kept for backwards compatibility with any file importing it from here.
export { navLinks };

/** Closes a DaisyUI focus-based dropdown after a menu item is chosen. */
const closeDropdown = () => {
  (document.activeElement as HTMLElement | null)?.blur();
};

const Navbar = () => {
  const router = useRouter();
  const pathname = usePathname();
  const dispatch = useDispatch();
  const user = useSelector((state: RootState) => state.auth.user);
  const loading = useSelector((state: RootState) => state.auth.loading);
  const cartCount = useCartCount();
  const { settings } = useSiteSettings();

  const handleLogout = useCallback(async () => {
    try {
      await logoutUser();
      dispatch(logout());
      router.push("/login");
      router.refresh();
    } catch (err) {
      console.error("Logout failed:", err);
      toast.error("Unable to log out. Please try again.");
    }
  }, [dispatch, router]);

  if (isHiddenRoute(pathname)) return null;

  const phone = settings.contactPhone || siteConfig.contact.phone;

  return (
    <>
      {/* ───────────── Desktop ───────────── */}
      <header className="sticky top-0 z-50 hidden w-full bg-secondary font-sans text-secondary-content shadow-lg md:block">
        {/* Top bar */}
        <div className=" px-6 py-3.5">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-6">
            <Logo size="md" />

            <div className="max-w-2xl flex-1">
              <SearchForm variant="desktop" />
            </div>

            <div className="flex items-center gap-5">
              <Link
                href="/cart"
                aria-label={
                  cartCount > 0 ? `Cart, ${cartCount} items` : "Cart"
                }
                className="group flex items-center gap-2 text-xs font-semibold transition-colors hover:text-primary"
              >
                <span className="relative">
                  <ShoppingCart
                    className="h-5 w-5 text-secondary-content/80 transition-colors group-hover:text-primary"
                    aria-hidden="true"
                  />
                  {cartCount > 0 && (
                    <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-content">
                      {cartCount > 99 ? "99+" : cartCount}
                    </span>
                  )}
                </span>
                <span>My Cart</span>
              </Link>

              <ThemeToggle className="btn btn-ghost btn-circle text-secondary-content hover:bg-secondary-content/10" />

              {loading ? (
                <div
                  className="skeleton h-10 w-28 rounded-full"
                  role="status"
                  aria-label="Loading account"
                />
              ) : user ? (
                <div className="dropdown dropdown-end">
                  <div
                    tabIndex={0}
                    role="button"
                    aria-label="Account menu"
                    className="flex cursor-pointer items-center gap-2.5 rounded-full border border-secondary-content/20 bg-secondary-content/10 p-1.5 pr-3 transition-colors hover:bg-secondary-content/15"
                  >
                    <UserAvatar name={user.name} imageUrl={user.imageUrl} />
                    <span className="max-w-20 truncate text-xs font-bold text-secondary-content">
                      {user.name?.split(" ")[0]}
                    </span>
                    <ChevronDown
                      className="h-3.5 w-3.5 text-secondary-content/60"
                      aria-hidden="true"
                    />
                  </div>

                  <div
                    tabIndex={0}
                    className="dropdown-content menu z-60 mt-3 w-64 space-y-3 rounded-2xl border border-base-300 bg-base-100 p-3 text-base-content shadow-2xl"
                  >
                    <div className="flex items-center gap-3 px-2 py-1">
                      <UserAvatar
                        name={user.name}
                        imageUrl={user.imageUrl}
                        size="md"
                      />
                      <div className="min-w-0">
                        <h4 className="truncate text-sm font-bold">
                          {user.name}
                        </h4>
                        <p className="mt-0.5 truncate text-xs text-base-content/60">
                          {user.email}
                        </p>
                      </div>
                    </div>

                    <div className="divider my-0 h-px bg-base-300" />

                    <ul className="menu gap-1 p-0 text-xs font-semibold">
                      <li>
                        <Link
                          href="/dashboard/profile"
                          onClick={closeDropdown}
                          className="rounded-xl px-3 py-2.5 transition-colors hover:bg-base-200"
                        >
                          <User
                            className="h-4 w-4 text-base-content/60"
                            aria-hidden="true"
                          />
                          My Profile
                        </Link>
                      </li>
                      <li>
                        <Link
                          href="/dashboard"
                          onClick={closeDropdown}
                          className="rounded-xl px-3 py-2.5 transition-colors hover:bg-base-200"
                        >
                          <MdDashboard
                            className="h-4 w-4 text-base-content/60"
                            aria-hidden="true"
                          />
                          Dashboard
                        </Link>
                      </li>
                    </ul>

                    <div className="divider my-0 h-px bg-base-300" />

                    <button
                      type="button"
                      onClick={() => {
                        closeDropdown();
                        void handleLogout();
                      }}
                      className="btn btn-error btn-soft btn-sm flex w-full items-center justify-center gap-2 rounded-xl text-xs font-bold"
                    >
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      Log Out
                    </button>
                  </div>
                </div>
              ) : (
                <Link
                  href="/login"
                  className="group flex items-center gap-2 text-xs font-semibold transition-colors hover:text-primary"
                >
                  <User
                    className="h-5 w-5 text-secondary-content/80 transition-colors group-hover:text-primary"
                    aria-hidden="true"
                  />
                  <span>Sign In</span>
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Navigation bar */}
        <div className="border-b border-secondary-content/20">
          <div className="mx-auto flex h-12 max-w-7xl items-center justify-between px-6">
            <Link
              href="/categories"
              className="flex h-9 items-center gap-2.5 rounded-lg bg-primary px-5 text-xs font-black uppercase tracking-wider text-primary-content transition-colors hover:bg-primary/90"
            >
              <LayoutGrid className="h-4 w-4" aria-hidden="true" />
              <span>Shop By Categories</span>
            </Link>

            <nav
              aria-label="Main navigation"
              className="flex items-center gap-8 text-xs font-bold uppercase tracking-wider"
            >
              {navLinks.map((link) => {
                const active = isActivePath(pathname, link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={`transition-colors hover:text-primary ${
                      active ? "text-primary" : "text-secondary-content/80"
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>

            {phone ? (
              <a
                href={telHref(phone)}
                className="flex items-center gap-2 text-xs font-bold text-secondary-content/80 transition-colors hover:text-primary"
              >
                <PhoneCall
                  className="h-4 w-4 text-primary"
                  aria-hidden="true"
                />
                <span>Need Help? {phone}</span>
              </a>
            ) : (
              <span aria-hidden="true" className="w-5" />
            )}
          </div>
        </div>
      </header>

      {/* ───────────── Mobile ───────────── */}
      <MobileNavbar
        user={user}
        loading={loading}
        cartCount={cartCount}
        handleLogout={handleLogout}
      />
    </>
  );
};

export default Navbar;