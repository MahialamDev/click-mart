"use client";

import { useId, useState, type FormEvent } from "react";
import { Loader2, Send } from "lucide-react";
import { toast } from "react-hot-toast";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface NewsletterFormProps {
  endpoint: string;
}

const NewsletterForm = ({ endpoint }: NewsletterFormProps) => {
  const inputId = useId();
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;

    const value = email.trim();
    if (!EMAIL_PATTERN.test(value)) {
      toast.error("Please enter a valid email address.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: value }),
      });
      if (!res.ok) throw new Error(`Request failed with status ${res.status}`);

      toast.success("You're subscribed. Thanks for joining!");
      setEmail("");
    } catch (err) {
      console.error("Newsletter subscription failed:", err);
      toast.error("Could not subscribe right now. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <label htmlFor={inputId} className="sr-only">
        Email address
      </label>
      <div className="relative">
        <input
          id={inputId}
          type="email"
          name="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter your email"
          autoComplete="email"
          required
          disabled={submitting}
          className="w-full rounded-xl border border-secondary-content/20 bg-secondary-content/10 py-2.5 pl-3 pr-12 text-sm text-secondary-content placeholder:text-secondary-content/50 focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={submitting}
          aria-label="Subscribe to newsletter"
          className="absolute bottom-1 right-1 top-1 flex items-center justify-center rounded-lg bg-primary px-3 font-bold text-primary-content transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Send className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>
    </form>
  );
};

export default NewsletterForm;