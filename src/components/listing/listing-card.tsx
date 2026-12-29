"use client";

import Link from "next/link";
import Image from "next/image";
import { Eye, MapPin, Star } from "lucide-react";
import type { Listing } from "@/features/shared/types";
import { listingCategoryName, listingSeller } from "@/features/shared/types";
import { conditionLabel, formatBDT } from "@/lib/format";
import { needsUnoptimized, resolveListingImage } from "@/lib/image-utils";
import { PriceTag } from "@/components/ui/price-tag";
import { StatusBadge } from "@/components/ui/status-badge";

export function ListingCard({ listing, eager = false }: { listing: Listing; eager?: boolean }) {
  const image = resolveListingImage(listing.images, listing.title, listingCategoryName(listing));
  const seller = listingSeller(listing);
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-line transition hover:shadow-md">
      <div className="relative aspect-[4/3] shrink-0 overflow-hidden bg-paper">
        <Image src={image} alt={listing.title} fill unoptimized={needsUnoptimized(image)} loading={eager ? "eager" : undefined} fetchPriority={eager ? "high" : undefined} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw" className="object-cover" />
        <span className="absolute top-3 left-3">
          <PriceTag>{formatBDT(listing.price)}</PriceTag>
        </span>
        {listing.isFeatured ? (
          <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-ink/85 px-2.5 py-1 text-xs font-semibold text-marigold">
            <Star className="h-3.5 w-3.5 fill-current" aria-hidden /> Featured
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-heading text-[17px] leading-snug font-semibold break-words">
          <Link href={`/listings/${listing._id}`} className="hover:text-pine">
            {listing.title}
          </Link>
        </h3>
        <p className="mt-1 line-clamp-2 text-sm text-ink-soft">{listing.description}</p>
        <p className="mt-2 flex items-center gap-1 text-sm text-ink-soft">
          <MapPin className="h-4 w-4 shrink-0" aria-hidden />
          <span className="break-words">
            {listingCategoryName(listing)} in {listing.location}
          </span>
        </p>
        {seller ? <p className="mt-1 text-xs break-words text-ink-soft">by {seller.businessName ?? seller.name}</p> : null}
        <div className="mt-3 flex items-center justify-between gap-2">
          <StatusBadge value={listing.condition} label={conditionLabel(listing.condition)} />
          <span className="inline-flex items-center gap-1 text-xs text-ink-soft">
            <Eye className="h-3.5 w-3.5" aria-hidden /> {listing.views}
          </span>
        </div>
        <div className="flex-1" aria-hidden />
        <Link
          href={`/listings/${listing._id}`}
          aria-label={`View details of ${listing.title}`}
          className="mt-4 inline-flex h-10 w-full items-center justify-center rounded-xl bg-marigold px-4 text-[15px] font-semibold text-ink transition hover:bg-marigold-dark"
        >
          View details
        </Link>
      </div>
    </article>
  );
}
