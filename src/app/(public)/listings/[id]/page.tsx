"use client";

import { use, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, Eye, Heart, MapPin, Package, Star } from "lucide-react";
import { toast } from "@heroui/react";
import { useListing, useListings } from "@/features/listings/hooks";
import { useMe } from "@/features/users/hooks";
import { useSellerReviews } from "@/features/reviews/hooks";
import { addToWishlist, removeFromWishlist } from "@/features/users/api";
import { listingCategoryId, listingCategoryName, listingSeller, listingSellerId } from "@/features/shared/types";
import { ListingCard } from "@/components/listing/listing-card";
import { ErrorState } from "@/components/ui/states";
import { PriceTag } from "@/components/ui/price-tag";
import { StatusBadge } from "@/components/ui/status-badge";
import { AppButton } from "@/components/ui/button";
import { useSession } from "@/lib/auth-client";
import { conditionLabel, formatBDT, formatDate } from "@/lib/format";
import { cn } from "@/lib/cn";
import { fallbackListingImage, isPlaceholderImage, needsUnoptimized } from "@/lib/image-utils";

export default function ListingDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const queryClient = useQueryClient();
  const { data: session } = useSession();
  const { data: me } = useMe();
  const { data: listing, isLoading, isError, refetch } = useListing(id);
  const [selected, setSelected] = useState(0);
  const [wishlistBusy, setWishlistBusy] = useState(false);

  const sellerId = listing ? listingSellerId(listing) : "";
  const seller = listing ? listingSeller(listing) : null;
  const reviewsQuery = useSellerReviews(sellerId);
  const avgRating = reviewsQuery.data?.data.length
    ? reviewsQuery.data.data.reduce((s, r) => s + r.rating, 0) / reviewsQuery.data.data.length
    : 0;
  const categoryId = listing ? listingCategoryId(listing) : "";
  const similar = useListings({ categoryId, limit: 4, page: 1 });
  const similarItems = (similar.data?.data ?? []).filter((l) => l._id !== id).slice(0, 4);

  const wishlistIds = (me?.wishlist ?? []).map((w) => (typeof w === "string" ? w : w._id));
  const saved = wishlistIds.includes(id);
  const isOwn = Boolean(me && sellerId && me._id === sellerId);
  // Admins manage the platform — no buying or wishlist (server enforces 403 too).
  const isAdmin = me?.role === "admin" || (session?.user as { role?: string } | undefined)?.role === "admin";

  const toggleWishlist = async () => {
    if (!session?.user) {
      toast.warning("Log in to save items", { description: "You need an account to use your wishlist." });
      return;
    }
    setWishlistBusy(true);
    try {
      if (saved) {
        await removeFromWishlist(id);
        toast.success("Removed from wishlist");
      } else {
        await addToWishlist(id);
        toast.success("Saved to wishlist");
      }
      queryClient.invalidateQueries({ queryKey: ["users", "me"] });
    } catch (e) {
      toast.danger("Could not update wishlist", { description: e instanceof Error ? e.message : undefined });
    } finally {
      setWishlistBusy(false);
    }
  };

  if (isLoading) {
    return (
      <main className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-10 sm:px-6 lg:grid-cols-2">
        <div className="aspect-[4/3] animate-pulse rounded-3xl bg-ink/10" />
        <div className="space-y-4">
          <div className="h-9 w-3/4 animate-pulse rounded bg-ink/10" />
          <div className="h-5 w-1/2 animate-pulse rounded bg-ink/10" />
          <div className="h-24 animate-pulse rounded-2xl bg-ink/10" />
        </div>
      </main>
    );
  }

  if (isError || !listing) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <ErrorState title="Listing not found" message="This item is not available. It may have been sold or removed." onRetry={() => void refetch()} />
      </main>
    );
  }

  const realImages = (listing.images ?? []).filter((src) => !isPlaceholderImage(src));
  const images = realImages.length ? realImages : [fallbackListingImage(listing.title, listingCategoryName(listing))];
  const mainImage = images[selected] ?? images[0];

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
        <div className="min-w-0">
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-paper ring-1 ring-line">
            {mainImage ? (
              <Image src={mainImage} alt={listing.title} fill preload fetchPriority="high" unoptimized={needsUnoptimized(mainImage)} sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
            ) : (
              <span className="flex h-full w-full items-center justify-center text-ink/25">
                <Package className="h-20 w-20" aria-hidden />
              </span>
            )}
            <span className="absolute top-4 left-4">
              <PriceTag>{formatBDT(listing.price)}</PriceTag>
            </span>
          </div>
          {images.length > 1 ? (
            <div className="mt-3 flex gap-2">
              {images.map((src, i) => (
                <button
                  key={src + i}
                  type="button"
                  onClick={() => setSelected(i)}
                  aria-label={`View photo ${i + 1}`}
                  aria-pressed={selected === i}
                  className={cn("relative h-20 w-24 overflow-hidden rounded-xl ring-2 ring-transparent", selected === i && "ring-marigold")}
                >
                  <Image src={src} alt="" fill unoptimized={needsUnoptimized(src)} sizes="96px" className="object-cover" />
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <div className="min-w-0">
          <h1 className="text-3xl font-bold break-words sm:text-4xl">{listing.title}</h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px] text-ink-soft">
            <span>{listingCategoryName(listing)}</span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-4 w-4" aria-hidden /> {listing.location}
            </span>
            <span className="inline-flex items-center gap-1">
              <Eye className="h-4 w-4" aria-hidden /> {listing.views} views
            </span>
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <PriceTag className="text-xl">{formatBDT(listing.price)}</PriceTag>
            <StatusBadge value={listing.condition} label={`Condition: ${conditionLabel(listing.condition)}`} />
            {listing.isFeatured ? <StatusBadge value="featured" label="Featured" /> : null}
          </div>

          <p className="mt-6 leading-relaxed break-words whitespace-pre-line text-ink-soft">{listing.description}</p>
          <p className="mt-3 text-sm text-ink-soft">Listed {formatDate(listing.createdAt)}</p>

          <div className="mt-7 flex flex-wrap gap-3">
            {isOwn ? (
              <span className="inline-flex h-11 items-center rounded-xl bg-paper px-4 font-semibold ring-1 ring-line">This is your listing</span>
            ) : isAdmin ? null : (
              <Link href={`/checkout?listingId=${listing._id}`} className="inline-flex h-11 items-center rounded-xl bg-marigold px-6 font-semibold text-ink transition hover:bg-marigold-dark">
                Buy now
              </Link>
            )}
            {!isAdmin ? (
              <AppButton variant="secondary" size="lg" onPress={() => void toggleWishlist()} isPending={wishlistBusy} ariaLabel={saved ? "Remove from wishlist" : "Save to wishlist"}>
                <Heart className={cn("mr-1.5 h-5 w-5", saved && "fill-rosewood text-rosewood")} aria-hidden />
                {saved ? "Saved" : "Save"}
              </AppButton>
            ) : null}
          </div>

          <div className="mt-8 rounded-2xl bg-white p-5 ring-1 ring-line">
            <p className="flex items-center gap-2 font-heading text-lg font-semibold break-words">
              {seller?.businessName ?? seller?.name ?? "Bechedaw seller"}
              <BadgeCheck className="h-5 w-5 text-pine" aria-hidden />
              <span className="text-sm font-normal text-ink-soft">, verified seller</span>
            </p>
            <p className="mt-1.5 flex items-center gap-1.5 text-sm text-ink-soft">
              <Star className="h-4 w-4 fill-marigold text-marigold-dark" aria-hidden />
              {reviewsQuery.data?.data.length ? (
                <>
                  {avgRating.toFixed(1)} from {reviewsQuery.data.data.length} reviews
                </>
              ) : (
                "No reviews yet"
              )}
            </p>
            <a href="#seller-reviews" className="mt-3 inline-block font-semibold text-pine hover:underline">
              View seller reviews
            </a>
          </div>
        </div>
      </div>

      <section id="seller-reviews" className="mt-12 scroll-mt-24" aria-labelledby="reviews-heading">
        <h2 id="reviews-heading" className="mb-4 text-2xl font-bold">Seller reviews</h2>
        {reviewsQuery.isLoading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className="h-28 animate-pulse rounded-2xl bg-white ring-1 ring-line" />
            ))}
          </div>
        ) : reviewsQuery.data?.data.length ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {reviewsQuery.data.data.slice(0, 6).map((r) => (
              <article key={r._id} className="rounded-2xl bg-white p-5 ring-1 ring-line">
                <p className="flex gap-0.5 text-marigold-dark" aria-label={`${r.rating} out of 5 stars`}>
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className={`h-4 w-4 ${i < r.rating ? "fill-current" : "opacity-30"}`} aria-hidden />
                  ))}
                </p>
                {r.comment ? <p className="mt-2 break-words">“{r.comment}”</p> : null}
                <p className="mt-2 text-sm break-words text-ink-soft">
                  {typeof r.reviewerId === "object" ? r.reviewerId.name : "Buyer"} · {formatDate(r.createdAt)}
                </p>
              </article>
            ))}
          </div>
        ) : (
          <p className="rounded-2xl bg-white p-6 text-ink-soft ring-1 ring-line">This seller has no reviews yet.</p>
        )}
      </section>

      {similarItems.length ? (
        <section className="mt-12" aria-labelledby="similar-heading">
          <h2 id="similar-heading" className="mb-5 text-2xl font-bold">Similar listings</h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {similarItems.map((l) => (
              <ListingCard key={l._id} listing={l} />
            ))}
          </div>
        </section>
      ) : null}
    </main>
  );
}
