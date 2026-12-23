"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Star, Trash2 } from "lucide-react";
import { toast } from "@heroui/react";
import { useAdminReviews } from "@/features/admin/hooks";
import { deleteReview } from "@/features/reviews/api";
import { reviewReviewer } from "@/features/shared/types";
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
  const { data, isLoading, isError, refetch } = useAdminReviews({ page, limit: 12 });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteReview(id),
    onSuccess: () => {
      toast.success("Review removed");
      queryClient.invalidateQueries({ queryKey: ["admin", "reviews"] });
    },
    onError: (e) => toast.danger("Could not remove review", { description: apiErrorMessage(e) }),
  });

  const rows = (data?.data ?? []).filter((r) => {
    if (rating && r.rating !== Number(rating)) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    const reviewer = reviewReviewer(r);
    return (reviewer?.name.toLowerCase().includes(q) ?? false) || (r.comment ?? "").toLowerCase().includes(q) || r.sellerId.toLowerCase().includes(q);
  });

  return (
    <div>
      <PageTitle title="Reviews" subtitle="Admin account" />
      <TableToolbar
        search={search}
        onSearch={setSearch}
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
        onFilter={setRating}
      />
      {isLoading ? (
        <SkeletonTable rows={6} />
      ) : isError ? (
        <ErrorState message="Reviews could not be loaded." onRetry={() => void refetch()} />
      ) : !rows.length ? (
        <EmptyState title="No reviews found" description="Reviews matching this filter will appear here." />
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl bg-white ring-1 ring-line">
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
                      <td className="px-4 py-3">{reviewer ? <><span className="block">{reviewer.name}</span><span className="block text-sm text-ink-soft">{reviewer.email}</span></> : "Unknown"}</td>
                      <td className="px-4 py-3">{r.sellerId.slice(-8)}</td>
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
