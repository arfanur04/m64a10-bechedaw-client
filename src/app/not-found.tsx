import Link from "next/link";
import { SearchX } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { AssistantWidget } from "@/components/layout/assistant-widget";
import { PriceTag } from "@/components/ui/price-tag";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto flex max-w-xl flex-1 flex-col items-center justify-center px-4 py-24 text-center">
        <PriceTag>404</PriceTag>
        <SearchX className="mt-6 h-12 w-12 text-ink/40" aria-hidden />
        <h1 className="mt-4 text-3xl font-bold">This item is not on the shelf.</h1>
        <p className="mt-2 text-ink-soft">The page may have moved or been removed.</p>
        <Link href="/" className="mt-7 inline-flex h-11 items-center rounded-xl bg-marigold px-5 font-semibold text-ink hover:bg-marigold-dark">
          Go to homepage
        </Link>
      </main>
      <Footer />
      <AssistantWidget />
    </div>
  );
}
