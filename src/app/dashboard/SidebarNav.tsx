'use client'
import Link from 'next/link';
import { CgProductHunt, CgProfile } from "react-icons/cg";
import { FaUserSecret } from "react-icons/fa6";
import { MdDashboard } from "react-icons/md";
import { usePathname } from 'next/navigation';

import React from 'react';


type SideLink = {
  href: string;
  label: string;
  icon:  "profile" | "product" | "dashboard" | "users";
};

const SidebarNav = ({ links }: { links: SideLink[] }) => {
  const pathName = usePathname();
  // all icons
  const icons = {
    profile: CgProfile,
    product: CgProductHunt,
    dashboard: MdDashboard,
    users: FaUserSecret
  }
    return (
         <div className="space-y-1.5">
        {links.map((link) => {
          const Icon = icons[link.icon];
          const isActive = link.href === '/dashboard'
            ? pathName === '/dashboard'
            : pathName.startsWith(link.href)
          
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`flex items-center gap-3 px-3 py-2.5 ${
                isActive
                  ? "bg-primary text-primary-content"
                  : "text-base-content/80 hover:text-base-content hover:bg-base-200"
              } rounded-lg font-medium text-sm transition-colors duration-200`}
                >
                  <Icon className="text-lg shrink-0" />
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </div>
    );
};

export default SidebarNav;