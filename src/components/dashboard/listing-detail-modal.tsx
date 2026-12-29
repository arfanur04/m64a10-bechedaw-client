"use client";

import { useState } from "react";
import { Modal } from "@heroui/react";
import { listingCategoryName, listingSeller, type Listing } from "@/features/shared/types";
import { StatusBadge } from "@/components/ui/status-badge";
import { AppButton } from "@/components/ui/button";
import { conditionLabel, formatBDT, formatDate } from "@/lib/format";
import { fallbackListingImage, isPlaceholderImage } from "@/lib/image-utils";
import { cn } from "@/lib/cn";

/**
 * Listing detail view for non-active listings. The public listing page only
 * serves active listings, so pending/rejected records are reviewed here
 * instead — callers already carry the full listing (images, description,
 * seller).
 */
export function ListingDetailModal({ listing, onClose }: { listing: Listing; onClose: () => void }) {
  const [selected, setSelected] = useState(0);
  const seller = listingSeller(listing);
  const images = (listing.images ?? []).filter((src) => !isPlaceholderImage(src));
  const gallery = images.length ? images : [fallbackListingImage(listing.title, listingCategoryName(listing))];
  const mainImage = gallery[selected] ?? gallery[0]!;
  const details: Array<[string, string]> = [
    ["Price", formatBDT(listing.price)],
    ["Condition", conditionLabel(listing.condition)],
    ["Category", listingCategoryName(listing)],
    ["Location", listing.location],
    ["Seller", seller?.businessName ?? seller?.name ?? "Seller"],
    ["Views", String(listing.views)],
    ["Listed", formatDate(listing.createdAt)],
  ];

  return (
    <Modal isOpen onOpenChange={(open) => !open && onClose()}>
      <Modal.Trigger className="hidden" aria-hidden tabIndex={-1} />
      <Modal.Backdrop>
        <Modal.Container size="lg">
          <Modal.Dialog>
            <Modal.Header>
              <Modal.Heading className="break-words">{listing.title}</Modal.Heading>
            </Modal.Header>
            <Modal.Body>
              <div className="max-h-[75vh] space-y-4 overflow-y-auto pr-1">
                <div className="overflow-hidden rounded-xl ring-1 ring-line">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={mainImage} alt={listing.title} className="h-56 w-full object-cover sm:h-72" />
                </div>
                {gallery.length > 1 ? (
                  <div className="flex flex-wrap gap-2">
                    {gallery.map((src, i) => (
                      <button
                        key={src + i}
                        type="button"
                        onClick={() => setSelected(i)}
                        aria-label={`Photo ${i + 1}`}
                        className={cn("h-14 w-[4.5rem] shrink-0 overflow-hidden rounded-lg ring-1 transition hover:ring-marigold sm:h-16 sm:w-20", i === selected ? "ring-marigold" : "ring-line")}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={src} alt="" className="h-full w-full object-cover" />
                      </button>
                    ))}
                  </div>
                ) : null}
                <p className="text-[15px] break-words whitespace-pre-line">{listing.description}</p>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-[15px] sm:grid-cols-3">
                  {details.map(([label, value]) => (
                    <div key={label} className="min-w-0">
                      <dt className="text-ink-soft">{label}</dt>
                      <dd className="font-medium break-words">{value}</dd>
                    </div>
                  ))}
                  <div>
                    <dt className="text-ink-soft">Status</dt>
                    <dd><StatusBadge value={listing.status} /></dd>
                  </div>
                </dl>
              </div>
            </Modal.Body>
            <Modal.Footer>
              {listing.status === "active" ? (
                <a href={`/listings/${listing._id}`} className="inline-flex h-10 items-center rounded-xl bg-marigold px-4 font-semibold text-ink transition hover:bg-marigold-dark">
                  View public listing
                </a>
              ) : null}
              <AppButton variant="secondary" onPress={onClose}>Close</AppButton>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}
