"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  LayoutGrid,
  LogIn,
  LogOut,
  Menu,
  ShoppingCart,
  User,
  X,
} from "lucide-react";
import { User as UserType } from "@/redux/features/auth/authSlice";
import { isActivePath, navLinks } from "@/lib/config/site";
import ThemeToggle from "@/components/UI/ThemeToggle";
import Logo from "@/components/UI/Logo";
import SearchForm from "@/components/UI/SearchForm";
import UserAvatar from "@/components/UI/UserAvatar";

interface MobileNavbarProps {
  user?: UserType | null;
  loading?: boolean;
  cartCount?: number;
  handleLogout: () => void | Promise<void>;
}

/** Height of the logo/actions row (h-14). The row slides away on scroll down. */
const TOP_ROW_HEIGHT = "-top-14";
const HIDE_AFTER_PX = 80;
const SCROLL_DELTA_PX = 8;

const FOCUSABLE =
  'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

const accountLinks = [
  { href: "/dashboard/profile", label: "My Profile", Icon: User },
  { href: "/dashboard", label: "Dashboard", Icon: LayoutDashboard },
];

const rowClasses = (active: boolean) =>
  `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
    active
      ? "bg-primary/15 font-semibold text-base-content"
      : "font-medium text-base-content/80 hover:bg-base-200 hover:text-base-content"
  }`;

const MobileNavbar = ({
  user,
  loading = false,
  cartCount = 0,
  handleLogout,
}: MobileNavbarProps) => {
  const pathname = usePathname();

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isHeaderVisible, setIsHeaderVisible] = useState(true);

  const lastScrollY = useRef(0);
  const ticking = useRef(false);
  const searchFocused = useRef(false);

  const drawerRef = useRef<HTMLElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);

  /* Hide the logo row when scrolling down, show it when scrolling up */
  useEffect(() => {
    lastScrollY.current = window.scrollY;

    const update = () => {
      ticking.current = false;
      const y = Math.max(window.scrollY, 0);
      const delta = y - lastScrollY.current;

      if (y <= HIDE_AFTER_PX) {
        setIsHeaderVisible(true);
        lastScrollY.current = y;
        return;
      }
      if (Math.abs(delta) < SCROLL_DELTA_PX) return;

      if (delta > 0 && !searchFocused.current) setIsHeaderVisible(false);
      else if (delta < 0) setIsHeaderVisible(true);

      lastScrollY.current = y;
    };

    const onScroll = () => {
      if (ticking.current) return;
      ticking.current = true;
      window.requestAnimationFrame(update);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  /* Drawer: scroll lock, Escape to close, focus trap, restore focus */
  useEffect(() => {
    if (!isDrawerOpen) return;

    const trigger = triggerRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsDrawerOpen(false);
        return;
      }
      if (e.key !== "Tab" || !drawerRef.current) return;

      const items = drawerRef.current.querySelectorAll<HTMLElement>(FOCUSABLE);
      if (items.length === 0) return;

      const first = items[0];
      const last = items[items.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
      trigger?.focus();
    };
  }, [isDrawerOpen]);

  const cartLabel = cartCount > 0 ? `Cart, ${cartCount} items` : "Cart";

  return (
    <>
      {/* ───────────── Sticky header ───────────── */}
      <header
        className={`sticky z-50 bg-secondary font-sans text-secondary-content shadow-md transition-[top] duration-300 motion-reduce:transition-none md:hidden ${
          isHeaderVisible ? "top-0" : TOP_ROW_HEIGHT
        }`}
      >
        <div className="flex h-14 items-center justify-between gap-2 border-b border-secondary-content/20 px-3">
          <div className="flex items-center gap-1">
            <button
              ref={triggerRef}
              type="button"
              onClick={() => setIsDrawerOpen(true)}
              aria-label="Open menu"
              aria-expanded={isDrawerOpen}
              aria-controls="mobile-drawer"
              className="flex h-10 w-10 items-center justify-center rounded-lg text-secondary-content/80 transition-colors hover:bg-secondary-content/10 hover:text-primary"
            >
              <Menu className="h-6 w-6" aria-hidden="true" />
            </button>
            <Logo size="sm" />
          </div>

          <div className="flex items-center gap-1">
            <Link
              href="/cart"
              aria-label={cartLabel}
              className="relative flex h-10 w-10 items-center justify-center rounded-lg text-secondary-content/80 transition-colors hover:bg-secondary-content/10 hover:text-primary"
            >
              <ShoppingCart className="h-6 w-6" aria-hidden="true" />
              {cartCount > 0 && (
                <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-content">
                  {cartCount > 99 ? "99+" : cartCount}
                </span>
              )}
            </Link>

            {loading ? (
              <div
                className="skeleton mx-1 h-8 w-8 rounded-full"
                role="status"
                aria-label="Loading account"
              />
            ) : user ? (
              <Link
                href="/dashboard/profile"
                aria-label="My profile"
                className="flex h-10 w-10 items-center justify-center"
              >
                <UserAvatar name={user.name} imageUrl={user.imageUrl} />
              </Link>
            ) : (
              <Link
                href="/login"
                aria-label="Sign in"
                className="flex h-10 w-10 items-center justify-center rounded-lg text-secondary-content/80 transition-colors hover:bg-secondary-content/10 hover:text-primary"
              >
                <User className="h-6 w-6" aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>

        <div
          className="px-3 py-2"
          onFocusCapture={() => {
            searchFocused.current = true;
          }}
          onBlurCapture={() => {
            searchFocused.current = false;
          }}
        >
          <SearchForm variant="mobile" />
        </div>
      </header>

      {/* ───────────── Backdrop ───────────── */}
      <div
        onClick={closeDrawer}
        aria-hidden="true"
        className={`fixed inset-0 z-60 bg-black/60 backdrop-blur-[2px] transition-opacity duration-300 motion-reduce:transition-none md:hidden ${
          isDrawerOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      {/* ───────────── Drawer ───────────── */}
      <aside
        id="mobile-drawer"
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label="Main menu"
        className={`fixed left-0 top-0 z-70 flex h-dvh w-[85%] max-w-sm flex-col border-r border-base-300 bg-base-100 text-base-content shadow-2xl transition-[transform,visibility] duration-300 ease-in-out motion-reduce:transition-none md:hidden ${
          isDrawerOpen ? "visible translate-x-0" : "invisible -translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-base-300 p-4">
          <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight">
            <LayoutGrid
              className="h-5 w-5 text-base-content/70"
              aria-hidden="true"
            />
            Menu
          </h2>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={closeDrawer}
            aria-label="Close menu"
            className="rounded-lg p-2 text-base-content/60 transition-colors hover:bg-base-200 hover:text-base-content"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain px-3 py-4">
          {user ? (
            <div className="mb-4 flex items-center gap-3 rounded-2xl bg-base-200 p-3">
              <UserAvatar
                name={user.name}
                imageUrl={user.imageUrl}
                size="md"
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-bold">{user.name}</p>
                <p className="truncate text-xs text-base-content/60">
                  {user.email}
                </p>
              </div>
            </div>
          ) : (
            !loading && (
              <Link
                href="/login"
                onClick={closeDrawer}
                className="btn btn-primary mb-4 w-full gap-2 rounded-xl"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                Sign In
              </Link>
            )
          )}

          <nav aria-label="Mobile navigation">
            <ul className="space-y-1">
              {navLinks.map((link) => {
                const active = isActivePath(pathname, link.href);
                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      onClick={closeDrawer}
                      aria-current={active ? "page" : undefined}
                      className={rowClasses(active)}
                    >
                      {link.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          {user && (
            <div className="mt-5 border-t border-base-300 pt-4">
              <p className="mb-1 px-3 text-xs font-semibold text-base-content/50">
                Account
              </p>
              <ul className="space-y-1">
                {accountLinks.map(({ href, label, Icon }) => {
                  const active = pathname === href;
                  return (
                    <li key={href}>
                      <Link
                        href={href}
                        onClick={closeDrawer}
                        aria-current={active ? "page" : undefined}
                        className={rowClasses(active)}
                      >
                        <Icon
                          className="h-4 w-4 text-base-content/60"
                          aria-hidden="true"
                        />
                        {label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>

        <div className="space-y-2 border-t border-base-300 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div className="flex items-center justify-between rounded-xl px-3 py-1">
            <span className="text-sm font-medium text-base-content/80">
              Appearance
            </span>
            <ThemeToggle className="btn btn-ghost btn-circle btn-sm text-base-content hover:bg-base-200" />
          </div>

          {user && (
            <button
              type="button"
              onClick={() => {
                closeDrawer();
                void handleLogout();
              }}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-error/20 bg-error/10 px-4 py-2.5 text-sm font-semibold text-error transition-colors hover:bg-error/20"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Log Out</span>
            </button>
          )}
        </div>
      </aside>
    </>
  );
};

export default MobileNavbar;