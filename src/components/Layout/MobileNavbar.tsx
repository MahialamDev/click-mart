"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ShoppingCart,
  Search,
  Menu,
  X,
  Zap,
  Home,
  LogOut,
  User,
  LayoutGrid,
} from "lucide-react";
import { User as UserType } from "@/redux/features/auth/authSlice";
import ThemeToggle from "@/components/UI/ThemeToggle";

type SideLink = {
  href: string;
  label: string;
};

interface MobileNavbarProps {
  user?: UserType | null;
  handleLogout: () => void;
  navLinks: SideLink[];
}

const MobileNavbar = ({ user, handleLogout, navLinks = [] }: MobileNavbarProps) => {
  const [showNav, setShowNav] = useState(false);

  // Scroll visibility management state
  const [showNavbar, setShowNavbar] = useState(true);
  const lastScrollY = useRef(0);

  // Scroll Direction Detect Logic
  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;

      // scroll down -> hide navbar
      // scroll up -> show navbar
      if (currentScrollY > lastScrollY.current && currentScrollY > 80) {
        setShowNavbar(false);
      } else {
        setShowNavbar(true);
      }

      lastScrollY.current = currentScrollY;
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <>
      {/* 1. Main Header Container - Auto Hide/Show Effect */}
      <div
        className={`block md:hidden fixed top-0 left-0 right-0 z-50 bg-secondary text-secondary-content transition-transform duration-300 ${
          showNavbar ? "translate-y-0" : "translate-y-[-55px]"
        }`}
      >
        {/* Header (Logo & Top Action Bar) */}
        <div className="flex items-center justify-between px-4 pt-3 pb-2 border-b border-secondary-content/20">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2">
            <span className="p-1.5 bg-primary text-primary-content rounded-lg">
              <Zap className="h-5 w-5 fill-current" />
            </span>
            <span className="text-xl font-black text-secondary-content tracking-wide">
              CLICK<span className="text-primary">MART</span>
            </span>
          </Link>

          {/* Right Actions */}
          <div className="flex items-center gap-3.5">
            <ThemeToggle className="btn btn-ghost btn-circle btn-sm text-secondary-content hover:bg-secondary-content/10" />

            {/* Cart Icon */}
            <Link href="/cart" className="relative text-secondary-content/80">
              <ShoppingCart className="h-6 w-6" />
              <span className="absolute -top-1.5 -right-2 bg-primary text-primary-content text-[10px] rounded-full h-4 w-4 flex items-center justify-center font-bold">
                0
              </span>
            </Link>
            

            {/* User Profile Avatar */}
            {user ? (
              <div className="dropdown dropdown-end">
                <div
                  tabIndex={0}
                  role="button"
                  className="w-8 h-8 rounded-full border border-primary overflow-hidden relative bg-secondary-content/10 flex items-center justify-center"
                >
                  {user?.imageUrl ? (
                    <Image
                      src={user.imageUrl}
                      alt={user?.name || "User"}
                      fill
                      sizes="32px"
                      className="object-cover"
                    />
                  ) : (
                    <span className="text-secondary-content font-bold text-xs">
                      {user?.name?.charAt(0)?.toUpperCase() || "U"}
                    </span>
                  )}
                </div>

                {/* Profile Dropdown Items */}
                <div
                  tabIndex={0}
                  className="dropdown-content menu z-[110] mt-3 w-56 p-3 shadow-2xl bg-base-100 text-base-content border border-base-300 rounded-xl space-y-2"
                >
                  <div className="px-2 py-1">
                    <h4 className="font-bold text-sm text-base-content truncate">{user?.name}</h4>
                    <p className="text-xs text-base-content/60 truncate">{user?.email}</p>
                  </div>
                  <div className="divider my-0 h-[1px] bg-base-300"></div>
                  <ul className="menu p-0 gap-1 text-xs">
                    <li>
                      <Link href="/dashboard/profile" className="hover:bg-base-200">
                        My Profile
                      </Link>
                    </li>
                    <li>
                      <Link href="/dashboard" className="hover:bg-base-200">
                        Dashboard
                      </Link>
                    </li>
                  </ul>
                  <button
                    onClick={handleLogout}
                    className="w-full btn btn-error btn-soft btn-xs rounded-lg py-1.5 text-xs mt-1"
                  >
                    Log Out
                  </button>
                </div>
              </div>
            )

              :
            <Link href="/login" className="relative text-secondary-content/80">
              <User className="h-6 w-6" />
            </Link>

          }

            {/* Hamburger Menu Trigger */}
            <button
              type="button"
              onClick={() => setShowNav(true)}
              className="text-secondary-content/80 hover:text-primary focus:outline-none p-1"
              aria-label="Open menu"
            >
              <Menu className="h-7 w-7" />
            </button>
          </div>
        </div>

        {/* Search Field Container */}
        <div className="px-4 pb-3 pt-2 border-b border-secondary-content/20 shadow-md">
          <div className="flex w-full bg-secondary-content/10 border border-secondary-content/20 rounded-lg overflow-hidden focus-within:border-primary transition-all">
            <input
              type="text"
              placeholder="Search products..."
              className="w-full px-3 py-2 bg-transparent text-secondary-content placeholder:text-secondary-content/60 text-xs focus:outline-none"
            />
            <button className="bg-primary text-primary-content px-4 py-2 font-bold flex items-center justify-center">
              <Search className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* 2. Content Spacer - Fixed Navbar-এর পেছনে কনটেন্ট যেন ঢেকে না যায় */}
      <div className="block md:hidden h-[110px]" />

      {/* 3. Backdrop Overlay */}
      {showNav && (
        <div
          onClick={() => setShowNav(false)}
          className="fixed inset-0 h-screen bg-base-content/60 backdrop-blur-xs z-[100] transition-opacity md:hidden"
        />
      )}

      {/* 4. Side Drawer Navigation */}
      <aside
        className={`fixed top-0 left-0 h-screen w-[75%] max-w-72 bg-base-100 text-base-content z-[110] shadow-2xl flex flex-col justify-between border-r border-base-300 transform transition-transform duration-300 ease-in-out md:hidden ${
          showNav ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div>
          {/* Sidebar Header */}
          <div className="flex items-center justify-between p-5 border-b border-base-300">
            <h2 className="text-lg font-bold text-base-content tracking-tight flex items-center gap-2">
              <LayoutGrid className="h-5 w-5 text-base-content/70" /> Menu
            </h2>
            <button
              type="button"
              onClick={() => setShowNav(false)}
              className="p-1.5 text-base-content/60 hover:text-base-content rounded-lg hover:bg-base-200 transition-colors"
              aria-label="Close menu"
            >
              <X size={20} />
            </button>
          </div>

          {/* Quick Actions */}
          <div className="p-4 grid grid-cols-2 gap-2 border-b border-base-300">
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

          {/* Nav Items Container */}
          <nav className="p-4 space-y-1 overflow-y-auto max-h-[60vh]">
            <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-base-content/60 mb-2">
              Navigation
            </p>
            
            {/* Default Pages Links */}
            <div className="pt-2 border-t border-base-300 space-y-1">
              { 
                navLinks.map((link) => { 
                  return (
                    <Link
                    key={link.href}
                href={link.href}
                onClick={() => setShowNav(false)}
                className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium text-base-content/80 hover:text-base-content hover:bg-base-200"
              >
                      { link.label}
              </Link>
                  )
                })
              }
              
            </div>
          </nav>
        </div>

        {/* Bottom Section (Logout) */}
        {user && (
          <div className="p-4 border-t border-base-300">
            <button
              type="button"
              onClick={() => {
                setShowNav(false);
                handleLogout();
              }}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-error/10 text-error hover:bg-error/20 font-semibold text-xs transition-colors border border-error/20"
            >
              <LogOut size={16} />
              <span>Log Out</span>
            </button>
          </div>
        )}
      </aside>
    </>
  );
};

export default MobileNavbar;