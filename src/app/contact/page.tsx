'use client';

import React, { useState } from 'react';
import {
  Mail,
  Phone,
  MapPin,
  Send,
  Clock,
  CheckCircle2,
  MessageSquare,
  HelpCircle,
  Globe,
  Share2,
  MessageCircle,
  AtSign,
} from 'lucide-react';

const faqs = [
  {
    q: 'What are the delivery charges and timelines?',
    a: 'Inside Dhaka delivery is ৳70 (1–2 business days) and outside Dhaka is ৳130 (3–5 business days) per store group.',
  },
  {
    q: 'How can I become a seller on ClickMart?',
    a: 'You can submit a store application from the "Become a Seller" page. Once our admin team approves your store, you can start listing products immediately.',
  },
  {
    q: 'What is your return and refund policy?',
    a: 'If you receive a damaged or wrong product, contact our support team within 48 hours of delivery with your order ID and photos for a quick replacement or refund.',
  },
  {
    q: 'Do you support Cash on Delivery (COD)?',
    a: 'Yes, Cash on Delivery is available nationwide across Bangladesh. Online payment gateways are currently being integrated.',
  },
];

export default function ContactPage() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    orderId: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const supportPhone = process.env.NEXT_PUBLIC_SUPPORT_PHONE || '+880 1700-000000';
  const supportEmail = process.env.NEXT_PUBLIC_SUPPORT_EMAIL || 'support@clickmart-bd.com';
  const storeAddress = process.env.NEXT_PUBLIC_STORE_ADDRESS || 'Jamalpur, Bangladesh';
  const facebookUrl = process.env.NEXT_PUBLIC_FACEBOOK_URL || '#';
  const instagramUrl = process.env.NEXT_PUBLIC_INSTAGRAM_URL || '#';
  const linkedinUrl = process.env.NEXT_PUBLIC_LINKEDIN_URL || '#';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    // Replace with your backend contact endpoint when ready
    await new Promise((resolve) => setTimeout(resolve, 900));

    setSubmitting(false);
    setSubmitted(true);
    setFormData({ name: '', email: '', subject: '', orderId: '', message: '' });
  };

  return (
    <div className="bg-base-100 min-h-screen py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold">
            <MessageSquare className="w-3.5 h-3.5" />
            We&apos;re here to help
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-base-content tracking-tight">
            Contact ClickMart Support
          </h1>
          <p className="text-sm sm:text-base text-base-content/60">
            Have questions about an order, delivery, or opening a seller store? Reach out to us and
            our team will get back to you as soon as possible.
          </p>
        </div>

        {/* Contact Info + Form */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Info Cards */}
          <div className="lg:col-span-5 space-y-4">
            <div className="p-5 bg-base-200/50 border border-base-200 rounded-2xl flex items-start gap-4 hover:border-primary/40 transition-colors">
              <div className="p-3 rounded-xl bg-primary/10 text-primary shrink-0">
                <Phone className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-sm text-base-content">Call Center</h4>
                <p className="text-sm text-base-content/70 mt-0.5">{supportPhone}</p>
                <p className="text-xs text-base-content/50 mt-1">
                  For urgent order &amp; delivery inquiries
                </p>
              </div>
            </div>

            <div className="p-5 bg-base-200/50 border border-base-200 rounded-2xl flex items-start gap-4 hover:border-primary/40 transition-colors">
              <div className="p-3 rounded-xl bg-primary/10 text-primary shrink-0">
                <Mail className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-sm text-base-content">Email Support</h4>
                <p className="text-sm text-base-content/70 mt-0.5">{supportEmail}</p>
                <p className="text-xs text-base-content/50 mt-1">
                  Average response time: within 24 hours
                </p>
              </div>
            </div>

            <div className="p-5 bg-base-200/50 border border-base-200 rounded-2xl flex items-start gap-4 hover:border-primary/40 transition-colors">
              <div className="p-3 rounded-xl bg-primary/10 text-primary shrink-0">
                <MapPin className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-sm text-base-content">Head Office</h4>
                <p className="text-sm text-base-content/70 mt-0.5">{storeAddress}</p>
                <p className="text-xs text-base-content/50 mt-1">
                  Serving customers nationwide across Bangladesh
                </p>
              </div>
            </div>

            <div className="p-5 bg-base-200/50 border border-base-200 rounded-2xl flex items-start gap-4 hover:border-primary/40 transition-colors">
              <div className="p-3 rounded-xl bg-primary/10 text-primary shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-sm text-base-content">Support Hours</h4>
                <p className="text-sm text-base-content/70 mt-0.5">
                  Saturday – Thursday: 9:00 AM – 8:00 PM
                </p>
                <p className="text-xs text-base-content/50 mt-1">Friday: Closed (Email only)</p>
              </div>
            </div>

            {/* Social Links */}
            <div className="p-5 bg-base-200/50 border border-base-200 rounded-2xl space-y-3">
              <h4 className="font-bold text-sm text-base-content">Connect With Us</h4>
              <div className="flex items-center gap-3">
                <a
                  href={facebookUrl}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Facebook"
                  className="btn btn-sm btn-circle btn-ghost bg-base-100 border border-base-300 hover:bg-primary hover:text-primary-content"
                >
                  <Share2 className="w-4 h-4" />
                </a>
                <a
                  href={instagramUrl}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Instagram"
                  className="btn btn-sm btn-circle btn-ghost bg-base-100 border border-base-300 hover:bg-primary hover:text-primary-content"
                >
                  <AtSign className="w-4 h-4" />
                </a>
                <a
                  href={linkedinUrl}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="LinkedIn"
                  className="btn btn-sm btn-circle btn-ghost bg-base-100 border border-base-300 hover:bg-primary hover:text-primary-content"
                >
                  <MessageCircle className="w-4 h-4" />
                </a>
                <a
                  href="https://click-mart-bd.vercel.app/"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Website"
                  className="btn btn-sm btn-circle btn-ghost bg-base-100 border border-base-300 hover:bg-primary hover:text-primary-content"
                >
                  <Globe className="w-4 h-4" />
                </a>
              </div>
            </div>
          </div>

          {/* Right: Contact Form */}
          <div className="lg:col-span-7 bg-base-200/40 border border-base-200 p-6 sm:p-8 rounded-2xl">
            <h2 className="text-xl font-bold text-base-content mb-1">Send us a message</h2>
            <p className="text-xs sm:text-sm text-base-content/60 mb-6">
              Fill out the form below and we&apos;ll reply to your email shortly.
            </p>

            {submitted && (
              <div className="alert alert-success mb-6 text-sm rounded-xl">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <span>
                  Thank you for contacting ClickMart! Your message has been received.
                </span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="form-control">
                  <label className="label py-1">
                    <span className="label-text text-xs font-semibold">Your Name *</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Md Mahi Alam"
                    className="input input-bordered w-full bg-base-100"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>
                <div className="form-control">
                  <label className="label py-1">
                    <span className="label-text text-xs font-semibold">Email Address *</span>
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="you@example.com"
                    className="input input-bordered w-full bg-base-100"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="form-control">
                  <label className="label py-1">
                    <span className="label-text text-xs font-semibold">Subject *</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Order inquiry, seller support..."
                    className="input input-bordered w-full bg-base-100"
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                  />
                </div>
                <div className="form-control">
                  <label className="label py-1">
                    <span className="label-text text-xs font-semibold">
                      Order ID <span className="text-base-content/40">(Optional)</span>
                    </span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. ORD-10245"
                    className="input input-bordered w-full bg-base-100"
                    value={formData.orderId}
                    onChange={(e) => setFormData({ ...formData, orderId: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-control">
                <label className="label py-1">
                  <span className="label-text text-xs font-semibold">Message *</span>
                </label>
                <textarea
                  required
                  placeholder="Write your message here..."
                  className="textarea textarea-bordered w-full bg-base-100"
                  rows={5}
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="btn btn-primary w-full sm:w-auto gap-2 rounded-xl px-8"
              >
                {submitting ? (
                  <>
                    <span className="loading loading-spinner loading-sm" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    Send Message
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* FAQ Section */}
        <div className="pt-6 border-t border-base-200">
          <div className="text-center max-w-xl mx-auto mb-8 space-y-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
              <HelpCircle className="w-4 h-4" />
              Quick Answers
            </div>
            <h2 className="text-2xl font-bold text-base-content">Frequently Asked Questions</h2>
            <p className="text-sm text-base-content/60">
              Find quick answers to common questions before sending a message.
            </p>
          </div>

          <div className="max-w-3xl mx-auto space-y-3">
            {faqs.map((item, idx) => (
              <div
                key={idx}
                className="collapse collapse-plus bg-base-200/40 border border-base-200 rounded-2xl"
              >
                <input type="radio" name="contact-faq" defaultChecked={idx === 0} />
                <div className="collapse-title text-sm sm:text-base font-bold text-base-content">
                  {item.q}
                </div>
                <div className="collapse-content text-sm text-base-content/70">
                  <p>{item.a}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}