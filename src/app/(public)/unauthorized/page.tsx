import type { Metadata } from "next";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { PriceTag } from "@/components/ui/price-tag";

export const metadata: Metadata = { title: "Unauthorized" };

export default function UnauthorizedPage() {
  return (
    <main className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <PriceTag>403</PriceTag>
      <ShieldAlert className="mt-6 h-12 w-12 text-rosewood" aria-hidden />
      <h1 className="mt-4 text-3xl font-bold">This area is for another account type.</h1>
      <p className="mt-2 text-ink-soft">Log in with the right account to continue.</p>
      <div className="mt-7 flex gap-3">
        <Link href="/login" className="inline-flex h-11 items-center rounded-xl bg-marigold px-5 font-semibold text-ink hover:bg-marigold-dark">
          Log in
        </Link>
        <Link href="/" className="inline-flex h-11 items-center rounded-xl px-5 font-semibold ring-1 ring-line hover:bg-white">
          Go to homepage
        </Link>
      </div>
    </main>
  );
}
