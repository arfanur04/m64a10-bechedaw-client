"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Pencil, Star, Trash2 } from "lucide-react";
import { toast } from "@heroui/react";
import { useMe } from "@/features/users/hooks";
import { useMyReviews } from "@/features/reviews/hooks";
import { deleteReview } from "@/features/reviews/api";
import { reviewSeller, type Review } from "@/features/shared/types";
import { EmptyState, ErrorState, PageTitle, SkeletonTable } from "@/components/ui/states";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { TableToolbar } from "@/components/dashboard/table-toolbar";
import { EditReviewModal } from "@/components/dashboard/edit-review-modal";
import { apiErrorMessage } from "@/lib/errors";
import { formatDate } from "@/lib/format";

export default function BuyerReviewsPage() {
  const { data: me } = useMe();
  const { data: reviews, isLoading, isError, refetch } = useMyReviews(me?._id);
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [ratingFilter, setRatingFilter] = useState("");
  const [toDelete, setToDelete] = useState<string | null>(null);
  const [editing, setEditing] = useState<Review | null>(null);

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteReview(id),
    onSuccess: () => {
      toast.success("Review deleted");
      queryClient.invalidateQueries({ queryKey: ["reviews"] });
    },
    onError: (e) => toast.danger("Could not delete review", { description: apiErrorMessage(e) }),
  });

  const rows = (reviews ?? []).filter((r) => {
    const q = search.trim().toLowerCase();
    const haystack = `${typeof r.listingId === "object" ? r.listingId.title : ""} ${r.sellerId} ${r.comment ?? ""}`.toLowerCase();
    if (q && !haystack.includes(q)) return false;
    if (ratingFilter && r.rating !== Number(ratingFilter)) return false;
    return true;
  });

  return (
    <div>
      <PageTitle title="My reviews" subtitle="Buyer account" />
      <TableToolbar
        search={search}
        onSearch={setSearch}
        filterLabel="Filter by rating"
        filterValue={ratingFilter}
        filterOptions={[
          { value: "", label: "Filter by rating — All" },
          { value: "5", label: "5 stars" },
          { value: "4", label: "4 stars" },
          { value: "3", label: "3 stars" },
          { value: "2", label: "2 stars" },
          { value: "1", label: "1 star" },
        ]}
        onFilter={setRatingFilter}
      />
      {isLoading ? (
        <SkeletonTable rows={5} />
      ) : isError ? (
        <ErrorState message="Your reviews could not be loaded." onRetry={() => void refetch()} />
      ) : !rows.length ? (
        <EmptyState title="No reviews yet" description="After an order is delivered you can leave a review from the order page." />
      ) : (
        <div className="relative overflow-x-auto rounded-2xl bg-white ring-1 ring-line">
          <table className="w-full min-w-[720px] text-left text-[15px]">
            <thead>
              <tr className="border-b border-line text-sm text-ink-soft">
                <th scope="col" className="px-4 py-3 font-semibold">Item</th>
                <th scope="col" className="px-4 py-3 font-semibold">Seller</th>
                <th scope="col" className="px-4 py-3 font-semibold">Rating</th>
                <th scope="col" className="px-4 py-3 font-semibold">Comment</th>
                <th scope="col" className="px-4 py-3 font-semibold">Date</th>
                <th scope="col" className="px-4 py-3 font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((r) => (
                <tr key={r._id}>
                  <td className="px-4 py-3">{typeof r.listingId === "object" ? r.listingId.title : r.listingId.slice(-6)}</td>
                  <td className="px-4 py-3">{reviewSeller(r) ? <><span className="block">{reviewSeller(r)?.businessName ?? reviewSeller(r)?.name}</span>{reviewSeller(r)?.email ? <span className="block max-w-[240px] truncate text-sm text-ink-soft" title={reviewSeller(r)?.email}>{reviewSeller(r)?.email}</span> : null}</> : typeof r.sellerId === "string" ? r.sellerId.slice(-8) : "Seller"}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className="flex gap-0.5 text-marigold-dark" aria-label={`${r.rating} out of 5 stars`}>
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className={`h-4 w-4 ${i < r.rating ? "fill-current" : "opacity-30"}`} aria-hidden />
                      ))}
                    </span>
                  </td>
                  <td className="max-w-[260px] px-4 py-3"><span className="block truncate">{r.comment ?? "—"}</span></td>
                  <td className="px-4 py-3 whitespace-nowrap">{formatDate(r.createdAt)}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className="flex gap-2">
                      <button type="button" onClick={() => setEditing(r)} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-pine ring-1 ring-line hover:bg-paper">
                        <Pencil className="h-4 w-4" aria-hidden /> Edit
                      </button>
                      <button type="button" onClick={() => setToDelete(r._id)} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-rosewood ring-1 ring-rosewood/30 hover:bg-rosewood/5">
                        <Trash2 className="h-4 w-4" aria-hidden /> Delete
                      </button>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editing ? <EditReviewModal key={editing._id} review={editing} onClose={() => setEditing(null)} /> : null}
      <ConfirmDialog
        isOpen={Boolean(toDelete)}
        title="Delete this review?"
        description="Your review will be removed permanently."
        confirmLabel="Delete review"
        danger
        isPending={deleteMutation.isPending}
        onClose={() => setToDelete(null)}
        onConfirm={() => { if (toDelete) deleteMutation.mutate(toDelete); setToDelete(null); }}
      />
    </div>
  );
}
