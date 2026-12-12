import Link from "next/link";
import Image from "next/image";
import { Zap } from "lucide-react";
import { useSiteSettings } from "@/Provider/SiteSettingsProvider";


interface LogoProps {
  size?: "sm" | "md";
  showIcon?: boolean;
  className?: string;
}

const sizes = {
  sm: { badge: "rounded-lg p-1.5", glyph: "h-4 w-4", text: "text-xl" },
  md: { badge: "rounded-xl p-2", glyph: "h-5 w-5", text: "text-2xl" },
};

const Logo = ({ size = "md", showIcon = true, className = "" }: LogoProps) => {
  const s = sizes[size];
  const { settings } = useSiteSettings();

  return (
    <Link
      href="/"
      aria-label={`${settings.siteName} home`}
      className={`group flex items-center gap-2 ${className}`}
    >
      {settings.siteLogo ? (
        <Image
          src={settings.siteLogo}
          alt=""
          width={size === "md" ? 44 : 36}
          height={size === "md" ? 44 : 36}
          className="max-h-11 w-auto object-contain"
        />
      ) : showIcon ? (
        <span
          className={`bg-primary text-primary-content shadow-md transition-transform group-hover:scale-105 ${s.badge}`}
        >
          <Zap className={`${s.glyph} fill-current`} aria-hidden="true" />
        </span>
      ) : null}
      <span
        className={`font-black uppercase tracking-tight text-secondary-content ${s.text}`}
      >
        {settings.siteName}
      </span>
    </Link>
  );
};

export default Logo;