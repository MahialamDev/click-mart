'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Mail, Phone, MapPin, Send, ShieldCheck, Truck, RotateCcw, MessageCircle } from 'lucide-react';
import { FaFacebookF } from 'react-icons/fa';
import Logo from '@/components/UI/Logo';
import { useSiteSettings } from '@/Provider/SiteSettingsProvider';
import { siteConfig } from '@/lib/config/site';

const hiddenNav = ['/dashboard'];

const Footer = () => {
  const pathname = usePathname();
  const { settings } = useSiteSettings();
  const address = settings.address || siteConfig.contact.address;
  const phone = settings.contactPhone || siteConfig.contact.phone;
  const email = settings.contactEmail || siteConfig.contact.email;
  const whatsappHref = settings.whatsappNumber
    ? `https://wa.me/${settings.whatsappNumber.replace(/\D/g, '')}`
    : null;

  // Hide footer in dashboard routes
  if (hiddenNav.some((route) => pathname.startsWith(route))) {
    return null;
  }

  return (
    <footer className="bg-secondary text-secondary-content font-sans border-t border-secondary-content/20">
      
      {/* Top Feature Highlights Bar */}
      <div className="bg-secondary-content/10 border-b border-secondary-content/20 py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-center md:text-left">
            <div className="flex items-center justify-center md:justify-start gap-4">
              <div className="p-3 bg-primary/10 text-primary rounded-xl">
                <Truck className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-bold text-secondary-content text-sm">Free Express Shipping</h4>
                <p className="text-xs text-secondary-content/60">On all orders over $99</p>
              </div>
            </div>

            <div className="flex items-center justify-center md:justify-start gap-4">
              <div className="p-3 bg-primary/10 text-primary rounded-xl">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-bold text-secondary-content text-sm">Genuine Warranty</h4>
                <p className="text-xs text-secondary-content/60">100% authentic electronic products</p>
              </div>
            </div>

            <div className="flex items-center justify-center md:justify-start gap-4">
              <div className="p-3 bg-primary/10 text-primary rounded-xl">
                <RotateCcw className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-bold text-secondary-content text-sm">7-Day Easy Return</h4>
                <p className="text-xs text-secondary-content/60">Hassle-free replacement policy</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8">
          
          {/* Brand Info */}
          <div className="sm:col-span-2 space-y-4">
            <Logo size="sm" showIcon={false} />
            <p className="text-xs sm:text-sm text-secondary-content/60 leading-relaxed max-w-sm">
              {settings.tagline || siteConfig.description}
            </p>
            
            {/* Social Icons */}
            <div className="flex space-x-3 pt-2">
              {settings.facebookUrl && (
                <a
                  href={settings.facebookUrl}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Facebook"
                  className="h-9 w-9 rounded-xl bg-secondary-content/10 flex items-center justify-center text-secondary-content/80 hover:bg-primary hover:text-primary-content transition-all"
                >
                  <FaFacebookF className="h-4 w-4" />
                </a>
              )}
              {whatsappHref && (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="WhatsApp"
                  className="h-9 w-9 rounded-xl bg-secondary-content/10 flex items-center justify-center text-secondary-content/80 hover:bg-primary hover:text-primary-content transition-all"
                >
                  <MessageCircle className="h-4 w-4" />
                </a>
              )}
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-secondary-content uppercase tracking-wider">Quick Navigation</h3>
            <ul className="space-y-2 text-xs font-medium">
              <li><Link href="/" className="hover:text-primary transition-colors">Home</Link></li>
              <li><Link href="/products" className="hover:text-primary transition-colors">All Products</Link></li>
              <li><Link href="/categories" className="hover:text-primary transition-colors">Shop by Categories</Link></li>
              <li><Link href="/store" className="hover:text-primary transition-colors">Stores</Link></li>
              <li><Link href="/hot-deals" className="hover:text-primary transition-colors">Hot Deals & Flash Sale</Link></li>
              <li><Link href="/become-a-seller" className="hover:text-primary transition-colors">Become a Seller</Link></li>
              <li><Link href="/cart" className="hover:text-primary transition-colors">Shopping Cart</Link></li>
            </ul>
          </div>

          {/* Customer Care */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-secondary-content uppercase tracking-wider">Customer Support</h3>
            <ul className="space-y-2 text-xs font-medium">
              <li><Link href="/contact" className="hover:text-primary transition-colors">Contact Us</Link></li>
              <li><a href="#" className="hover:text-primary transition-colors">Order Tracking</a></li>
              <li><a href="#" className="hover:text-primary transition-colors">Shipping & Delivery Info</a></li>
              <li><a href="#" className="hover:text-primary transition-colors">Return Policy</a></li>
              <li><a href="#" className="hover:text-primary transition-colors">Terms & Privacy Policy</a></li>
            </ul>
          </div>

          {/* Newsletter Subscription */}
          <div className="space-y-3 sm:col-span-2 lg:col-span-1">
            <h3 className="text-xs font-bold text-secondary-content uppercase tracking-wider">Newsletter</h3>
            <p className="text-xs text-secondary-content/60 leading-relaxed">
              Get weekly updates on exclusive gadget deals and tech trends.
            </p>
            <form onSubmit={(e) => e.preventDefault()} className="space-y-2">
              <div className="relative">
                <input
                  type="email"
                  placeholder="Enter email address"
                  className="w-full px-3 py-2 pr-10 bg-secondary-content/10 border border-secondary-content/20 rounded-xl text-xs text-secondary-content placeholder:text-secondary-content/50 focus:outline-none focus:ring-1 focus:ring-primary"
                />
                <button
                  type="submit"
                  className="absolute right-1 top-1 bottom-1 px-3 bg-primary hover:bg-primary/90 text-primary-content font-bold rounded-lg transition-colors flex items-center justify-center"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </div>
            </form>
          </div>

        </div>

        {/* Address & Contact Strip */}
        <div className="mt-10 pt-8 border-t border-secondary-content/20 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-secondary-content/60">
          {address && (
            <div className="flex items-center gap-3">
              <MapPin className="h-4 w-4 text-primary shrink-0" />
              <span>{address}</span>
            </div>
          )}
          {phone && (
            <a href={`tel:${phone.replace(/[^\d+]/g, '')}`} className="flex items-center gap-3">
              <Phone className="h-4 w-4 text-primary shrink-0" />
              <span>{phone}</span>
            </a>
          )}
          {email && (
            <a href={`mailto:${email}`} className="flex items-center gap-3">
              <Mail className="h-4 w-4 text-primary shrink-0" />
              <span>{email}</span>
            </a>
          )}
        </div>
      </div>

      {/* Bottom Copyright Bar */}
      <div className="bg-secondary py-4 border-t border-secondary-content/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between text-[11px] text-secondary-content/50 gap-2">
          <p>© {new Date().getUTCFullYear()} {settings.siteName}. All rights reserved.</p>
          <div className="flex space-x-4">
            <a href="#" className="hover:text-secondary-content transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-secondary-content transition-colors">Terms of Service</a>
            <a href="#" className="hover:text-secondary-content transition-colors">Cookies</a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;