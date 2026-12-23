import type { Metadata } from "next";
import { Suspense } from "react";
import { ListingsBrowser } from "@/components/listing/listings-browser";
import { SkeletonGrid } from "@/components/ui/states";

export const metadata: Metadata = { title: "Browse listings" };

export default function ListingsPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <SkeletonGrid count={9} />
        </main>
      }
    >
      <ListingsBrowser />
    </Suspense>
  );
}
