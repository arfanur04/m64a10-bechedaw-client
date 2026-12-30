"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Star, Trash2 } from "lucide-react";
import { toast } from "@heroui/react";
import { useAdminReviews } from "@/features/admin/hooks";
import { deleteReview } from "@/features/reviews/api";
import { reviewReviewer, reviewSeller } from "@/features/shared/types";
import { UserDetailModal } from "@/components/dashboard/user-detail-modal";
import { TableToolbar } from "@/components/dashboard/table-toolbar";
import { EmptyState, ErrorState, PageTitle, SkeletonTable } from "@/components/ui/states";
import { Pagination } from "@/components/ui/pagination";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { apiErrorMessage } from "@/lib/errors";

export default function AdminReviewsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [rating, setRating] = useState("");
  const [page, setPage] = useState(1);
  const [toDelete, setToDelete] = useState<string | null>(null);
  const [viewingUserId, setViewingUserId] = useState<string | null>(null);
  const { data, isLoading, isError, refetch } = useAdminReviews({ search: search || undefined, rating: rating || undefined, page, limit: 12 });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteReview(id),
    onSuccess: () => {
      toast.success("Review removed");
      queryClient.invalidateQueries({ queryKey: ["admin", "reviews"] });
    },
    onError: (e) => toast.danger("Could not remove review", { description: apiErrorMessage(e) }),
  });

  const rows = data?.data ?? [];

  return (
    <div>
      <PageTitle title="Reviews" subtitle="Admin account" />
      <TableToolbar
        search={search}
        onSearch={(v) => { setSearch(v); setPage(1); }}
        filterLabel="Filter by rating"
        filterValue={rating}
        filterOptions={[
          { value: "", label: "Filter by rating — All" },
          { value: "5", label: "5 stars" },
          { value: "4", label: "4 stars" },
          { value: "3", label: "3 stars" },
          { value: "2", label: "2 stars" },
          { value: "1", label: "1 star" },
        ]}
        onFilter={(v) => { setRating(v); setPage(1); }}
      />
      {isLoading ? (
        <SkeletonTable rows={6} />
      ) : isError ? (
        <ErrorState message="Reviews could not be loaded." onRetry={() => void refetch()} />
      ) : !rows.length ? (
        <EmptyState title="No reviews found" description="Reviews matching this filter will appear here." />
      ) : (
        <>
          <div className="relative overflow-x-auto rounded-2xl bg-white ring-1 ring-line">
            <table className="w-full min-w-[820px] text-left text-[15px]">
              <thead>
                <tr className="border-b border-line text-sm text-ink-soft">
                  <th scope="col" className="px-4 py-3 font-semibold">Reviewer</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Seller</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Rating</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Comment</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((r) => {
                  const reviewer = reviewReviewer(r);
                  return (
                    <tr key={r._id}>
                      <td className="px-4 py-3">{reviewer ? <><button type="button" onClick={() => setViewingUserId(reviewer._id)} className="block text-left hover:text-pine hover:underline" title={reviewer.name}>{reviewer.name}</button><span className="block max-w-[240px] truncate text-sm text-ink-soft" title={reviewer.email}>{reviewer.email}</span></> : "Unknown"}</td>
                      <td className="px-4 py-3">{reviewSeller(r) ? <><button type="button" onClick={() => setViewingUserId(reviewSeller(r)!._id)} className="block text-left font-medium hover:text-pine hover:underline" title={reviewSeller(r)?.businessName ?? reviewSeller(r)?.name}>{reviewSeller(r)?.businessName ?? reviewSeller(r)?.name}</button>{reviewSeller(r)?.email ? <span className="block max-w-[240px] truncate text-sm text-ink-soft" title={reviewSeller(r)?.email}>{reviewSeller(r)?.email}</span> : null}</> : typeof r.sellerId === "string" ? r.sellerId.slice(-8) : "Seller"}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="flex gap-0.5 text-marigold-dark" aria-label={`${r.rating} out of 5 stars`}>
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star key={i} className={`h-4 w-4 ${i < r.rating ? "fill-current" : "opacity-30"}`} aria-hidden />
                          ))}
                        </span>
                      </td>
                      <td className="max-w-[320px] px-4 py-3"><span className="block truncate">{r.comment ?? "—"}</span></td>
                      <td className="px-4 py-3">
                        <button type="button" onClick={() => setToDelete(r._id)} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-rosewood ring-1 ring-rosewood/30 hover:bg-rosewood/5">
                          <Trash2 className="h-4 w-4" aria-hidden /> Remove
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {data ? <Pagination page={data.meta.page} totalPages={data.meta.totalPages} onPage={setPage} /> : null}
        </>
      )}
      {viewingUserId ? <UserDetailModal key={viewingUserId} userId={viewingUserId} onClose={() => setViewingUserId(null)} /> : null}
      <ConfirmDialog
        isOpen={Boolean(toDelete)}
        title="Remove this review?"
        description="The review will be removed permanently."
        confirmLabel="Remove review"
        danger
        isPending={deleteMutation.isPending}
        onClose={() => setToDelete(null)}
        onConfirm={() => { if (toDelete) deleteMutation.mutate(toDelete); setToDelete(null); }}
      />
    </div>
  );
}
