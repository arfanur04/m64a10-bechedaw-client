"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Package, Trash2 } from "lucide-react";
import { toast } from "@heroui/react";
import { useMyWishlist } from "@/features/users/hooks";
import { removeFromWishlist } from "@/features/users/api";
import { EmptyState, ErrorState, PageTitle } from "@/components/ui/states";
import { PriceTag } from "@/components/ui/price-tag";
import { apiErrorMessage } from "@/lib/errors";
import { conditionLabel, formatBDT } from "@/lib/format";
import { needsUnoptimized } from "@/lib/image-utils";
import { cn } from "@/lib/cn";

/**
 * Shared by the buyer (/dashboard/user/wishlist) and seller
 * (/dashboard/seller/wishlist) routes. Pending sellers land here via the
 * buyer route (see the user layout exception); approved sellers use their
 * own dashboard route. Items come from GET /users/wishlist with safe fields.
 */
export function MyWishlist() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: items, isLoading, isError, refetch } = useMyWishlist();

  const removeMutation = useMutation({
    mutationFn: (id: string) => removeFromWishlist(id),
    onSuccess: () => {
      toast.success("Removed from wishlist");
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
    onError: (e) => toast.danger("Could not remove item", { description: apiErrorMessage(e) }),
  });

  return (
    <div>
      <PageTitle title="My wishlist" subtitle="Saved listings" />
      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-hidden>
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-64 animate-pulse rounded-2xl bg-white ring-1 ring-line" />
          ))}
        </div>
      ) : isError ? (
        <ErrorState message="Your wishlist could not be loaded." onRetry={() => void refetch()} />
      ) : !items?.length ? (
        <EmptyState
          title="No saved items yet"
          description="Tap Save on any listing and it will show up here."
          actionLabel="Browse listings"
          onAction={() => router.push("/listings")}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <article key={item.id} className="flex flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-line">
              <div className="relative aspect-[4/3] bg-paper">
                {item.image ? (
                  <Image src={item.image} alt={item.title} fill unoptimized={needsUnoptimized(item.image)} sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw" className="object-cover" />
                ) : (
                  <span className="flex h-full w-full items-center justify-center text-ink/25"><Package className="h-10 w-10" aria-hidden /></span>
                )}
                {!item.available ? (
                  <span className="absolute top-3 left-3 rounded-full bg-ink px-2.5 py-1 text-xs font-semibold text-white">
                    {item.status === "sold" ? "Sold" : "Unavailable"}
                  </span>
                ) : null}
              </div>
              <div className="flex flex-1 flex-col p-4">
                {item.available ? (
                  <Link href={`/listings/${item.id}`} className="font-heading font-semibold break-words hover:text-pine">
                    {item.title}
                  </Link>
                ) : (
                  <span className="font-heading font-semibold break-words">{item.title}</span>
                )}
                <p className="mt-1.5">
                  <PriceTag>{formatBDT(item.price)}</PriceTag>
                </p>
                <p className="mt-1 text-sm break-words text-ink-soft">
                  {conditionLabel(item.condition)} · {item.category} · {item.location}
                </p>
                <div className="mt-auto flex flex-wrap gap-2 pt-4">
                  {item.available ? (
                    <Link
                      href={`/listings/${item.id}`}
                      className="inline-flex h-9 items-center rounded-lg bg-marigold px-3.5 text-sm font-semibold text-ink transition hover:bg-marigold-dark"
                    >
                      View details
                    </Link>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => removeMutation.mutate(item.id)}
                    disabled={removeMutation.isPending}
                    className={cn(
                      "inline-flex h-9 items-center gap-1 rounded-lg px-3 text-sm font-semibold text-rosewood ring-1 ring-rosewood/30 hover:bg-rosewood/5 disabled:opacity-50",
                      !item.available && "ml-auto",
                    )}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden />
                    {removeMutation.isPending && removeMutation.variables === item.id ? "Removing…" : "Remove"}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
