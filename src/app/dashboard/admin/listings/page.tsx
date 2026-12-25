"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Star, Trash2 } from "lucide-react";
import { toast } from "@heroui/react";
import { useAdminListings } from "@/features/admin/hooks";
import { adminDeleteListing, setListingFeatured, setListingStatus } from "@/features/admin/api";
import { listingSeller } from "@/features/shared/types";
import { TableToolbar } from "@/components/dashboard/table-toolbar";
import { EmptyState, ErrorState, PageTitle, SkeletonTable } from "@/components/ui/states";
import { Pagination } from "@/components/ui/pagination";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { StatusBadge } from "@/components/ui/status-badge";
import { apiErrorMessage } from "@/lib/errors";
import { formatBDT } from "@/lib/format";
import { inputClass } from "@/components/ui/field";
import { cn } from "@/lib/cn";

function AdminListingsContent() {
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const sellerId = searchParams.get("sellerId") ?? "";
  const sellerName = searchParams.get("sellerName") ?? "";
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [toRemove, setToRemove] = useState<{ id: string; title: string } | null>(null);

  const { data, isLoading, isError, refetch } = useAdminListings({ search: search || undefined, status: status || undefined, sellerId: sellerId || undefined, sort, page, limit: 12 });
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["admin", "listings"] });

  const statusMutation = useMutation({
    mutationFn: (v: { id: string; status: "active" | "rejected" }) => setListingStatus(v.id, v.status),
    onSuccess: () => { toast.success("Listing updated"); invalidate(); },
    onError: (e) => toast.danger("Could not update listing", { description: apiErrorMessage(e) }),
  });
  const featuredMutation = useMutation({
    mutationFn: (v: { id: string; featured: boolean }) => setListingFeatured(v.id, v.featured),
    onSuccess: () => { toast.success("Featured flag updated"); invalidate(); },
    onError: (e) => toast.danger("Could not update listing", { description: apiErrorMessage(e) }),
  });
  const removeMutation = useMutation({
    mutationFn: (id: string) => adminDeleteListing(id),
    onSuccess: () => { toast.success("Listing removed"); invalidate(); },
    onError: (e) => toast.danger("Could not remove listing", { description: apiErrorMessage(e) }),
  });

  return (
    <div>
      <PageTitle title="Listings" subtitle="Admin account" />
      {sellerId ? (
        <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm ring-1 ring-line">
          <span>Showing listings for <span className="font-semibold">{sellerName || "selected seller"}</span></span>
          <Link href="/dashboard/admin/listings" className="font-semibold text-pine hover:underline">Clear filter</Link>
          <Link href="/dashboard/admin/sellers" className="font-semibold text-pine hover:underline">Back to sellers</Link>
        </div>
      ) : null}
      <TableToolbar
        search={search}
        onSearch={(v) => { setSearch(v); setPage(1); }}
        searchPlaceholder="Search by title"
        filterLabel="Filter by status"
        filterValue={status}
        filterOptions={[
          { value: "", label: "Filter by status — All" },
          { value: "pending", label: "Pending" },
          { value: "active", label: "Active" },
          { value: "rejected", label: "Rejected" },
          { value: "sold", label: "Sold" },
        ]}
        onFilter={(v) => { setStatus(v); setPage(1); }}
      >
        <label className="block">
          <span className="sr-only">Sort listings</span>
          <select value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }} className={inputClass} aria-label="Sort listings">
            <option value="newest">Sort — Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="views">Most viewed</option>
          </select>
        </label>
      </TableToolbar>
      {isLoading ? (
        <SkeletonTable rows={6} />
      ) : isError ? (
        <ErrorState message="Listings could not be loaded." onRetry={() => void refetch()} />
      ) : !data?.data.length ? (
        <EmptyState title="No listings found" description={sellerId ? "This seller has no listings matching the current filters." : "Listings matching this filter will appear here."} />
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl bg-white ring-1 ring-line">
            <table className="w-full min-w-[900px] text-left text-[15px]">
              <thead>
                <tr className="border-b border-line text-sm text-ink-soft">
                  <th scope="col" className="px-4 py-3 font-semibold">Title</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Seller</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Price</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Feature</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Decision</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.data.map((l) => {
                  const seller = listingSeller(l);
                  return (
                    <tr key={l._id}>
                      <td className="px-4 py-3">
                        <Link href={`/listings/${l._id}`} className="font-medium hover:text-pine">{l.title}</Link>
                      </td>
                      <td className="px-4 py-3">{seller?.businessName ?? seller?.name ?? (typeof l.sellerId === "string" ? l.sellerId.slice(-8) : "Seller")}</td>
                      <td className="px-4 py-3 whitespace-nowrap">{formatBDT(l.price)}</td>
                      <td className="px-4 py-3"><StatusBadge value={l.status} /></td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => featuredMutation.mutate({ id: l._id, featured: !l.isFeatured })}
                          className={cn("inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold ring-1", l.isFeatured ? "bg-marigold text-ink ring-marigold" : "ring-line hover:bg-paper")}
                        >
                          <Star className={cn("h-4 w-4", l.isFeatured && "fill-current")} aria-hidden />
                          {l.isFeatured ? "Featured" : "Feature"}
                        </button>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="flex flex-wrap gap-2">
                          <Link href={`/listings/${l._id}`} className="inline-flex h-8 items-center rounded-lg px-3 text-sm font-semibold ring-1 ring-line hover:bg-paper">View</Link>
                          {l.status === "pending" ? (
                            <>
                              <button type="button" onClick={() => statusMutation.mutate({ id: l._id, status: "active" })} className="inline-flex h-8 items-center rounded-lg bg-marigold px-3 text-sm font-semibold text-ink hover:bg-marigold-dark">Approve</button>
                              <button type="button" onClick={() => statusMutation.mutate({ id: l._id, status: "rejected" })} className="inline-flex h-8 items-center rounded-lg px-3 text-sm font-semibold text-rosewood ring-1 ring-rosewood/30 hover:bg-rosewood/5">Reject</button>
                            </>
                          ) : l.status === "active" ? (
                            <button type="button" onClick={() => statusMutation.mutate({ id: l._id, status: "rejected" })} className="inline-flex h-8 items-center rounded-lg px-3 text-sm font-semibold text-rosewood ring-1 ring-rosewood/30 hover:bg-rosewood/5">Reject</button>
                          ) : null}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <button type="button" onClick={() => setToRemove({ id: l._id, title: l.title })} aria-label={`Remove ${l.title}`} className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-rosewood ring-1 ring-rosewood/30 hover:bg-rosewood/5">
                          <Trash2 className="h-4 w-4" aria-hidden />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination page={data.meta.page} totalPages={data.meta.totalPages} onPage={setPage} />
        </>
      )}
      <ConfirmDialog
        isOpen={Boolean(toRemove)}
        title="Remove this listing?"
        description={`“${toRemove?.title}” will be removed from Bechedaw.`}
        confirmLabel="Remove listing"
        danger
        isPending={removeMutation.isPending}
        onClose={() => setToRemove(null)}
        onConfirm={() => { if (toRemove) removeMutation.mutate(toRemove.id); setToRemove(null); }}
      />
    </div>
  );
}

export default function AdminListingsPage() {
  return (
    <Suspense>
      <SellerKeyedListings />
    </Suspense>
  );
}

function SellerKeyedListings() {
  const sellerId = useSearchParams().get("sellerId") ?? "";
  // Remount on seller change so filters/page reset to the new seller's list.
  return <AdminListingsContent key={sellerId} />;
}
