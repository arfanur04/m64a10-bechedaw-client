"use client";

import Link from "next/link";
import { useSession } from "@/lib/auth-client";
import { SellerApplicationForm } from "@/components/dashboard/seller-application-form";
import { PriceTag } from "@/components/ui/price-tag";
import { AppButton } from "@/components/ui/button";

export default function BecomeSellerPage() {
  const { data: session, isPending } = useSession();
  return (
    <main className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1fr_480px]">
      <div className="min-w-0">
        <PriceTag>Sell on Bechedaw</PriceTag>
        <h1 className="mt-5 text-4xl leading-tight font-bold sm:text-5xl">
          Good things deserve
          <br />a second owner.
        </h1>
        <p className="mt-4 max-w-lg text-lg text-ink-soft">
          Become a seller to list pre-owned goods for buyers across Bangladesh. Every listing is reviewed by an admin
          before it goes live, and payments are verified securely through Stripe.
        </p>
        <ul className="mt-8 space-y-3 text-[15px] text-ink-soft">
          <li>✓ Apply with your business name and an optional NID document</li>
          <li>✓ Admin approval unlocks your seller dashboard</li>
          <li>✓ New listings start as pending until reviewed</li>
        </ul>
      </div>
      <section aria-label="Seller application" className="min-w-0">
        {isPending ? (
          <div className="h-96 animate-pulse rounded-3xl bg-white ring-1 ring-line" />
        ) : session?.user ? (
          <SellerApplicationForm />
        ) : (
          <div className="rounded-3xl bg-white p-6 ring-1 ring-line">
            <h2 className="font-heading text-xl font-semibold">Log in to apply</h2>
            <p className="mt-2 text-ink-soft">You need a Bechedaw account before you can become a seller.</p>
            <div className="mt-5 flex gap-2">
              <Link href="/login?callbackUrl=/become-seller">
                <AppButton>Log in</AppButton>
              </Link>
              <Link href="/register">
                <AppButton variant="secondary">Register</AppButton>
              </Link>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
