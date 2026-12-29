"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, ArrowUpDown, Star, Trash2 } from "lucide-react";
import { toast } from "@heroui/react";
import { useAdminListings } from "@/features/admin/hooks";
import { adminDeleteListing, setListingFeatured, setListingStatus } from "@/features/admin/api";
import { listingSeller, type Listing } from "@/features/shared/types";
import { TableToolbar } from "@/components/dashboard/table-toolbar";
import { ListingDetailModal } from "@/components/dashboard/listing-detail-modal";
import { EmptyState, ErrorState, PageTitle, SkeletonTable } from "@/components/ui/states";
import { Pagination } from "@/components/ui/pagination";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { StatusBadge } from "@/components/ui/status-badge";
import { apiErrorMessage } from "@/lib/errors";
import { formatBDT } from "@/lib/format";
import { inputClass } from "@/components/ui/field";
import { cn } from "@/lib/cn";

const DECISION_TONES: Record<string, string> = {
  active: "bg-pine/10 text-pine ring-pine/30",
  pending: "bg-marigold/20 text-ink ring-marigold/50",
  rejected: "bg-rosewood/10 text-rosewood ring-rosewood/30",
};

function AdminListingsContent() {
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const sellerId = searchParams.get("sellerId") ?? "";
  const sellerName = searchParams.get("sellerName") ?? "";
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  // Status filter lives in the URL (?status=), preserving ?sellerId=; invalid
  // values are ignored (unfiltered).
  const rawStatus = searchParams.get("status") ?? "";
  const status = (["active", "pending", "rejected", "sold"] as string[]).includes(rawStatus) ? rawStatus : "";

  const updateStatus = (v: string) => {
    setPage(1);
    const params = new URLSearchParams(searchParams.toString());
    if (v) params.set("status", v);
    else params.delete("status");
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };
  const [toRemove, setToRemove] = useState<{ id: string; title: string } | null>(null);
  const [viewing, setViewing] = useState<Listing | null>(null);
  // Immediate decision selection per row (for instant UI update); cleared
  // after the refetch on success, and on error so the select snaps back.
  const [decisionDraft, setDecisionDraft] = useState<Partial<Record<string, "pending" | "active" | "rejected">>>({});

  const { data, isLoading, isError, refetch } = useAdminListings({ search: search || undefined, status: status || undefined, sellerId: sellerId || undefined, sort, page, limit: 12 });
  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["admin", "listings"] }),
      // Public listing queries (browse/detail/featured) must not keep serving
      // the pre-decision status from cache either.
      queryClient.invalidateQueries({ queryKey: ["listings"] }),
    ]);
  };

  const statusMutation = useMutation({
    mutationFn: (v: { id: string; status: "pending" | "active" | "rejected" }) => setListingStatus(v.id, v.status),
    onSuccess: async (_d, v) => {
      toast.success("Listing updated");
      await invalidate();
      setDecisionDraft((prev) => {
        if (!(v.id in prev)) return prev;
        const next = { ...prev };
        delete next[v.id];
        return next;
      });
    },
    onError: (e, v) => {
      setDecisionDraft((prev) => {
        if (!(v.id in prev)) return prev;
        const next = { ...prev };
        delete next[v.id];
        return next;
      });
      toast.danger("Could not update listing", { description: apiErrorMessage(e) });
    },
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
        onFilter={updateStatus}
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
          <div className="relative overflow-x-auto rounded-2xl bg-white ring-1 ring-line">
            <table className="w-full min-w-[900px] text-left text-[15px]">
              <thead>
                <tr className="border-b border-line text-sm text-ink-soft">
                  <th scope="col" className="px-4 py-3 font-semibold">Title</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Seller</th>
                  <th scope="col" className="px-4 py-3 font-semibold" aria-sort={sort === "price_asc" ? "ascending" : sort === "price_desc" ? "descending" : undefined}>
                    <button
                      type="button"
                      onClick={() => { setSort(sort === "price_asc" ? "price_desc" : "price_asc"); setPage(1); }}
                      className="inline-flex items-center gap-1 hover:text-ink"
                      aria-label="Sort by price"
                    >
                      Price
                      {sort === "price_asc" ? (
                        <ArrowUp className="h-3.5 w-3.5" aria-hidden />
                      ) : sort === "price_desc" ? (
                        <ArrowDown className="h-3.5 w-3.5" aria-hidden />
                      ) : (
                        <ArrowUpDown className="h-3.5 w-3.5 opacity-50" aria-hidden />
                      )}
                    </button>
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Feature</th>
                  <th scope="col" className="px-4 py-3 font-semibold">View</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.data.map((l) => {
                  const seller = listingSeller(l);
                  return (
                    <tr key={l._id}>
                      <td className="max-w-[280px] px-4 py-3">
                        {l.status === "active" ? (
                          <Link href={`/listings/${l._id}`} className="font-medium break-words line-clamp-2 hover:text-pine" title={l.title}>{l.title}</Link>
                        ) : (
                          // The public page only serves active listings, so
                          // pending/rejected/sold titles open the admin detail view.
                          <button type="button" onClick={() => setViewing(l)} className="font-medium break-words line-clamp-2 hover:text-pine" title={l.title}>{l.title}</button>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className="block break-words">{seller?.businessName ?? seller?.name ?? (typeof l.sellerId === "string" ? l.sellerId.slice(-8) : "Seller")}</span>
                        {seller?.email ? <span className="block max-w-[240px] truncate text-sm text-ink-soft" title={seller.email}>{seller.email}</span> : null}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">{formatBDT(l.price)}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {l.status !== "sold" ? (
                          <select
                            aria-label={`Status for ${l.title}`}
                            value={decisionDraft[l._id] ?? l.status}
                            disabled={statusMutation.isPending}
                            onChange={(e) => {
                              const v = e.target.value as "pending" | "active" | "rejected";
                              if (v !== l.status) {
                                setDecisionDraft((prev) => ({ ...prev, [l._id]: v }));
                                statusMutation.mutate({ id: l._id, status: v });
                              }
                            }}
                            className={cn("h-8 rounded-lg px-2 text-sm font-semibold ring-1", DECISION_TONES[decisionDraft[l._id] ?? l.status] ?? "bg-white text-ink ring-line")}
                          >
                            <option value="active">Approve</option>
                            <option value="pending">Pending</option>
                            <option value="rejected">Reject</option>
                          </select>
                        ) : (
                          <StatusBadge value={l.status} />
                        )}
                      </td>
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
                        <button type="button" onClick={() => setViewing(l)} className="inline-flex h-8 items-center rounded-lg px-3 text-sm font-semibold ring-1 ring-line hover:bg-paper">View</button>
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
      {viewing ? <ListingDetailModal key={viewing._id} listing={viewing} onClose={() => setViewing(null)} /> : null}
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
