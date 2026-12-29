import type { Metadata } from "next";
import { BadgeCheck, CreditCard, ShieldCheck } from "lucide-react";
import { PriceTag } from "@/components/ui/price-tag";

const VALUES = [
  { icon: BadgeCheck, title: "Verified sellers", text: "An admin approves every seller." },
  { icon: ShieldCheck, title: "Checked listings", text: "Each item is reviewed before it goes live." },
  { icon: CreditCard, title: "Safe payment", text: "Every payment is verified on the server." },
];

export const metadata: Metadata = { title: "About us" };

export default function AboutPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-14 sm:px-6">
      <PriceTag>About Bechedaw</PriceTag>
      <h1 className="mt-5 text-4xl font-bold sm:text-5xl">About Bechedaw</h1>
      <p className="mt-4 max-w-2xl text-lg text-ink-soft">
        A checked, searchable place to buy and sell, instead of scattered social groups.
      </p>
      <p className="mt-4 max-w-2xl leading-relaxed text-ink-soft">
        Bechedaw.com is a marketplace for pre-owned goods in Bangladesh, with prices in BDT (৳). Sellers are approved by
        an admin, listings are moderated before they appear, and payments run through Stripe Checkout with server-side
        verification — so what you see is what you get, and your money moves safely.
      </p>
      <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {VALUES.map((v) => (
          <div key={v.title} className="rounded-2xl bg-white p-6 ring-1 ring-line">
            <v.icon className="h-8 w-8 text-pine" aria-hidden />
            <h2 className="mt-3 font-heading text-lg font-semibold">{v.title}</h2>
            <p className="mt-1 text-sm text-ink-soft">{v.text}</p>
          </div>
        ))}
      </div>
    </main>
  );
}
