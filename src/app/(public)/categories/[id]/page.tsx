"use client";

import { Suspense, use } from "react";
import { ListingsBrowser } from "@/components/listing/listings-browser";
import { SkeletonGrid } from "@/components/ui/states";

export default function CategoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <SkeletonGrid count={9} />
        </main>
      }
    >
      <ListingsBrowser presetCategoryId={id} />
    </Suspense>
  );
}
