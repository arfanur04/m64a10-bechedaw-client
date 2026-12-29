"use client";

import { useEffect } from "react";
import Link from "next/link";
import { toast } from "@heroui/react";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  BadgeCheck,
  Bot,
  CreditCard,
  FolderOpen,
  ShieldCheck,
  Star,
  Store,
  Users,
} from "lucide-react";
import { useFeaturedListings } from "@/features/listings/hooks";
import { useCategories } from "@/features/categories/hooks";
import { useTestimonials } from "@/features/reviews/hooks";
import { ListingCard } from "@/components/listing/listing-card";
import { SkeletonGrid, EmptyState, ErrorState } from "@/components/ui/states";
import { PriceTag } from "@/components/ui/price-tag";
import { AppButton } from "@/components/ui/button";
import { formatBDT } from "@/lib/format";
import { GOOGLE_WELCOME_KEY, useSession } from "@/lib/auth-client";

function FadeIn({ children, className }: { children: React.ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.35 }}
    >
      {children}
    </motion.div>
  );
}

const STEPS = [
  { n: "1", title: "Create an account", text: "Join as buyer or seller" },
  { n: "2", title: "List or browse", text: "Post an item or find one" },
  { n: "3", title: "Pay securely", text: "Stripe checkout, verified on the server" },
  { n: "4", title: "Receive and review", text: "Rate your seller" },
];

const WHY = [
  { icon: BadgeCheck, title: "Verified sellers", text: "An admin approves every seller before they can list." },
  { icon: ShieldCheck, title: "Moderated listings", text: "Each item is reviewed before it goes live." },
  { icon: CreditCard, title: "Secure payments", text: "Every payment is verified on the server via Stripe." },
  { icon: Users, title: "Community reviews", text: "One review per delivered order keeps sellers honest." },
  { icon: Bot, title: "AI assistant", text: "Ask the Bechedaw Assistant to find items for you." },
];

export default function HomePage() {
  const router = useRouter();
  const { data: session, isPending: sessionPending } = useSession();

  // One-time "Welcome back" after the Google OAuth redirect (flag set on the
  // login page). Only toast when a session actually exists, so a cancelled
  // sign-in stays silent; the flag is consumed either way, so refreshes
  // never re-toast.
  useEffect(() => {
    if (sessionPending) return;
    let pendingWelcome = false;
    try {
      pendingWelcome = sessionStorage.getItem(GOOGLE_WELCOME_KEY) === "1";
      sessionStorage.removeItem(GOOGLE_WELCOME_KEY);
    } catch {
      // Storage unavailable: no toast.
    }
    if (pendingWelcome && session?.user) toast.success("Welcome back");
  }, [sessionPending, session?.user]);
  const featured = useFeaturedListings(8);
  const categories = useCategories();
  const testimonials = useTestimonials();
  const priceTags = (featured.data?.data ?? []).slice(0, 4).map((l) => formatBDT(l.price));

  return (
    <main>
      {/* Hero */}
      <section className="mx-auto max-w-7xl px-4 pt-12 pb-10 sm:px-6 lg:pt-16">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2">
          <div>
            <FadeIn>
              <PriceTag>Pre-owned marketplace · Bangladesh</PriceTag>
              <h1 className="mt-5 text-5xl leading-[1.02] font-bold tracking-tight sm:text-6xl">
                Old things,
                <br />
                new homes.
              </h1>
              <p className="mt-4 max-w-lg text-lg text-ink-soft">
                Buy and sell pre-owned goods with verified sellers near you.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link href="/become-seller">
                  <AppButton size="lg">Start selling</AppButton>
                </Link>
                <Link href="/listings">
                  <AppButton size="lg" variant="secondary">
                    Explore listings <ArrowRight className="ml-1.5 h-4.5 w-4.5" aria-hidden />
                  </AppButton>
                </Link>
              </div>
            </FadeIn>
          </div>
          <FadeIn className="relative min-w-0">
            <div className="grid grid-cols-2 gap-4">
              {(featured.data?.data ?? []).slice(0, 2).map((l) => (
                <div key={l._id} className="rounded-3xl bg-white p-5 ring-1 ring-line">
                  <PriceTag>{formatBDT(l.price)}</PriceTag>
                  <p className="mt-3 font-heading font-semibold break-words">{l.title}</p>
                  <p className="text-sm break-words text-ink-soft">{l.location}</p>
                </div>
              ))}
              {priceTags.length === 0 ? (
                <>
                  <div className="rounded-3xl bg-white p-5 ring-1 ring-line"><PriceTag>৳28,500</PriceTag><p className="mt-3 font-heading font-semibold">iPhone 12, 128 GB</p><p className="text-sm text-ink-soft">Dhanmondi, Dhaka</p></div>
                  <div className="rounded-3xl bg-white p-5 ring-1 ring-line"><PriceTag>৳6,200</PriceTag><p className="mt-3 font-heading font-semibold">Teak study table</p><p className="text-sm text-ink-soft">Rangpur Sadar</p></div>
                </>
              ) : null}
            </div>
          </FadeIn>
        </div>
      </section>

      {/* Featured */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6" aria-labelledby="featured-heading">
        <FadeIn>
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <h2 id="featured-heading" className="text-3xl font-bold">Featured listings</h2>
            <Link href="/listings" className="font-semibold text-pine hover:underline">
              View all listings →
            </Link>
          </div>
        </FadeIn>
        {featured.isLoading ? (
          <SkeletonGrid count={8} />
        ) : featured.isError ? (
          <ErrorState message="Featured listings could not be loaded." onRetry={() => void featured.refetch()} />
        ) : !featured.data?.data.length ? (
          <EmptyState title="No featured listings yet" description="Check back soon — new checked items are added by verified sellers." actionLabel="Browse all listings" onAction={() => router.push("/listings")} />
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {featured.data.data.map((l, i) => (
              <ListingCard key={l._id} listing={l} eager={i < 4} />
            ))}
          </div>
        )}
      </section>

      {/* Popular categories */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6" aria-labelledby="categories-heading">
        <FadeIn>
          <h2 id="categories-heading" className="mb-6 text-3xl font-bold">Popular categories</h2>
        </FadeIn>
        {categories.isLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-24 animate-pulse rounded-2xl bg-white ring-1 ring-line" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {(categories.data ?? []).map((c) => (
              <Link key={c._id} href={`/categories/${c._id}`} className="group flex items-center gap-4 rounded-2xl bg-white p-5 ring-1 ring-line transition hover:ring-marigold">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-marigold/25 text-ink transition group-hover:bg-marigold">
                  <FolderOpen className="h-6 w-6" aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className="block font-heading text-lg font-semibold break-words">{c.name}</span>
                  {c.description ? <span className="block text-sm break-words text-ink-soft">{c.description}</span> : null}
                </span>
                <ArrowRight className="ml-auto h-5 w-5 text-ink/30 transition group-hover:text-ink" aria-hidden />
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* How it works */}
      <section className="border-y border-line bg-white" aria-labelledby="how-heading">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <FadeIn>
            <h2 id="how-heading" className="mb-8 text-center text-3xl font-bold">How it works</h2>
          </FadeIn>
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s) => (
              <FadeIn key={s.n}>
                <div className="text-center">
                  <PriceTag className="text-base">{s.n}</PriceTag>
                  <h3 className="mt-4 font-heading text-lg font-semibold">{s.title}</h3>
                  <p className="mt-1 text-sm text-ink-soft">{s.text}</p>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* Why choose us */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6" aria-labelledby="why-heading">
        <FadeIn>
          <h2 id="why-heading" className="mb-8 text-3xl font-bold">Why choose Bechedaw</h2>
        </FadeIn>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {WHY.map((w) => (
            <FadeIn key={w.title}>
              <div className="h-full rounded-2xl bg-white p-5 ring-1 ring-line">
                <w.icon className="h-7 w-7 text-pine" aria-hidden />
                <h3 className="mt-3 font-heading font-semibold">{w.title}</h3>
                <p className="mt-1 text-sm text-ink-soft">{w.text}</p>
              </div>
            </FadeIn>
          ))}
        </div>
      </section>

      {/* Testimonials */}
      <section className="mx-auto max-w-7xl px-4 pb-14 sm:px-6" aria-labelledby="testimonials-heading">
        <FadeIn>
          <h2 id="testimonials-heading" className="mb-8 text-3xl font-bold">What buyers say</h2>
        </FadeIn>
        {testimonials.isLoading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-36 animate-pulse rounded-2xl bg-white ring-1 ring-line" />
            ))}
          </div>
        ) : testimonials.data?.length ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {testimonials.data.slice(0, 3).map((t) => (
              <figure key={t._id} className="min-w-0 rounded-2xl bg-white p-6 ring-1 ring-line">
                <span className="flex gap-0.5 text-marigold-dark" aria-label={`${t.rating} out of 5 stars`}>
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className={`h-4 w-4 ${i < t.rating ? "fill-current" : "opacity-30"}`} aria-hidden />
                  ))}
                </span>
                <blockquote className="mt-3 font-heading text-lg leading-snug break-words">“{t.comment ?? "Great experience on Bechedaw."}”</blockquote>
                <figcaption className="mt-3 text-sm break-words text-ink-soft">
                  {typeof t.reviewerId === "object" ? t.reviewerId.name : "Bechedaw buyer"}
                  {typeof t.listingId === "object" && t.listingId.title ? ` · ${t.listingId.title}` : ""}
                </figcaption>
              </figure>
            ))}
          </div>
        ) : null}
      </section>

      {/* Seller CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        <FadeIn>
          <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-ink px-6 py-10 text-white sm:px-10 lg:flex-row lg:items-center">
            <div>
              <h2 className="text-3xl font-bold">Something lying unused at home?</h2>
              <p className="mt-2 max-w-xl text-white/70">Turn it into cash. Apply to become a verified seller and list your first item today.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/become-seller">
                <AppButton size="lg"><Store className="mr-1.5 h-5 w-5" aria-hidden /> Start selling</AppButton>
              </Link>
              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent("bechedaw:open-assistant"))}
                className="inline-flex h-11 items-center rounded-xl bg-white/10 px-5 font-semibold text-white ring-1 ring-white/25 transition hover:bg-white/20"
              >
                <Bot className="mr-1.5 h-5 w-5" aria-hidden /> Ask AI
              </button>
            </div>
          </div>
        </FadeIn>
      </section>
    </main>
  );
}
