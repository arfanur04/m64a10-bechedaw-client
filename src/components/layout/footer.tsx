"use client";

import { useState } from "react";
import Link from "next/link";
import { Mail, Phone } from "lucide-react";
import { toast } from "@heroui/react";
import { Logo } from "@/components/layout/logo";

function XIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M18.9 2.1h3.4l-7.4 8.5 8.7 11.3h-6.8l-5.3-6.9-6.1 6.9H2l7.9-9.1L1.5 2.1h7l4.8 6.3 5.6-6.3zm-1.2 17.8h1.9L7.4 4H5.4l12.3 15.9z" />
    </svg>
  );
}

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M13.5 21v-7h2.4l.4-3h-2.8V9.1c0-.9.3-1.5 1.6-1.5h1.3V4.9c-.3 0-1.1-.1-2-.1-2 0-3.4 1.2-3.4 3.5V11H8.5v3H11v7h2.5z" />
    </svg>
  );
}

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

function LinkedinIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9h4v12H3zM9 9h3.8v1.7h.1c.5-1 1.8-2 3.7-2 4 0 4.7 2.6 4.7 6V21h-4v-5.5c0-1.3 0-3-1.9-3s-2.2 1.4-2.2 2.9V21H9z" />
    </svg>
  );
}

const LINK_GROUPS = [
  {
    title: "Explore",
    links: [
      { href: "/", label: "Home" },
      { href: "/listings", label: "Browse" },
      { href: "/categories", label: "Categories" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/about", label: "About us" },
      { href: "/contact", label: "Contact" },
      { href: "/terms", label: "Terms" },
    ],
  },
];

export function Footer() {
  const [email, setEmail] = useState("");
  const subscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    toast.success("Subscribed", { description: "New listing alerts will be sent to your email (demo)." });
    setEmail("");
  };

  return (
    <footer className="mt-auto bg-ink text-white">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-12 sm:px-6 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo dark />
          <p className="mt-4 max-w-xs text-sm text-white/70">Buy and sell pre-owned goods nearby.</p>
          <div className="mt-5 flex gap-2">
            {[
              { label: "Bechedaw on X", icon: <XIcon className="h-4 w-4" /> },
              { label: "Bechedaw on Facebook", icon: <FacebookIcon className="h-4.5 w-4.5" /> },
              { label: "Bechedaw on Instagram", icon: <InstagramIcon className="h-4.5 w-4.5" /> },
              { label: "Bechedaw on LinkedIn", icon: <LinkedinIcon className="h-4.5 w-4.5" /> },
            ].map((s) => (
              <a
                key={s.label}
                href="#"
                aria-label={s.label}
                onClick={(e) => e.preventDefault()}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/10 transition hover:bg-marigold hover:text-ink"
              >
                {s.icon}
              </a>
            ))}
          </div>
        </div>
        {LINK_GROUPS.map((g) => (
          <nav key={g.title} aria-label={g.title}>
            <p className="font-heading font-semibold">{g.title}</p>
            <ul className="mt-4 space-y-2.5 text-sm text-white/75">
              {g.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="hover:text-marigold">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
        <div>
          <p className="font-heading font-semibold">Get new listings by email</p>
          <form onSubmit={subscribe} className="mt-4 flex gap-2">
            <label className="sr-only" htmlFor="newsletter-email">Your email</label>
            <input
              id="newsletter-email"
              type="email"
              suppressHydrationWarning
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Your email"
              className="h-11 min-w-0 flex-1 rounded-xl border border-white/20 bg-white/10 px-3.5 text-base text-white placeholder:text-white/50 outline-none focus:border-marigold sm:text-[15px]"
            />
            <button type="submit" className="h-11 shrink-0 rounded-xl bg-marigold px-4 font-semibold text-ink transition hover:bg-marigold-dark">
              Subscribe
            </button>
          </form>
          <ul className="mt-5 space-y-2 text-sm text-white/75">
            <li className="flex items-center gap-2">
              <Mail className="h-4 w-4" aria-hidden /> hello@bechedaw.com
            </li>
            <li className="flex items-center gap-2">
              <Phone className="h-4 w-4" aria-hidden /> +880 1700-000000
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto max-w-7xl px-4 py-4 text-xs text-white/60 sm:px-6">© 2026 Bechedaw.com · All rights reserved.</p>
      </div>
    </footer>
  );
}
