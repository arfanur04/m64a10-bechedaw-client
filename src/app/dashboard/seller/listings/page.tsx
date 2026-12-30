"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "@heroui/react";
import { fetchMyListings, deleteListing } from "@/features/listings/api";
import { TableToolbar } from "@/components/dashboard/table-toolbar";
import { ListingDetailModal } from "@/components/dashboard/listing-detail-modal";
import type { Listing } from "@/features/shared/types";
import { EmptyState, ErrorState, PageTitle, SkeletonTable } from "@/components/ui/states";
import { Pagination } from "@/components/ui/pagination";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { StatusBadge } from "@/components/ui/status-badge";
import { AppButton } from "@/components/ui/button";
import { apiErrorMessage } from "@/lib/errors";
import { formatBDT, formatDate } from "@/lib/format";

const PAGE_SIZE = 12;

const STATUS_VALUES = ["active", "pending", "rejected", "sold"] as const;

function SellerListingsContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  // Status filter lives in the URL (?status=) so overview-card links,
  // reloads and Back keep it; invalid values are ignored (unfiltered).
  const rawStatus = searchParams.get("status") ?? "";
  const status = (STATUS_VALUES as readonly string[]).includes(rawStatus) ? rawStatus : "";
  const [page, setPage] = useState(1);
  const [toDelete, setToDelete] = useState<string | null>(null);
  const [viewing, setViewing] = useState<Listing | null>(null);

  const updateStatus = (v: string) => {
    setPage(1);
    const params = new URLSearchParams(searchParams.toString());
    if (v) params.set("status", v);
    else params.delete("status");
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["listings", "mine", page, status, search],
    queryFn: () => fetchMyListings({ page, limit: PAGE_SIZE, status: status || undefined, search: search || undefined }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteListing(id),
    onSuccess: () => {
      toast.success("Listing deleted");
      queryClient.invalidateQueries({ queryKey: ["listings"] });
    },
    onError: (e) => toast.danger("Could not delete listing", { description: apiErrorMessage(e) }),
  });

  const rows = data?.data ?? [];
  const totalPages = data?.meta.totalPages ?? 1;

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PageTitle title="My listings" subtitle="Seller account" />
        <Link href="/dashboard/seller/listings/create">
          <AppButton><Plus className="mr-1.5 h-4.5 w-4.5" aria-hidden /> Create listing</AppButton>
        </Link>
      </div>
      <TableToolbar
        search={search}
        onSearch={(v) => { setSearch(v); setPage(1); }}
        searchPlaceholder="Search your listings"
        filterLabel="Filter by status"
        filterValue={status}
        filterOptions={[
          { value: "", label: "Filter by status — All" },
          { value: "active", label: "Active" },
          { value: "pending", label: "Pending" },
          { value: "rejected", label: "Rejected" },
          { value: "sold", label: "Sold" },
        ]}
        onFilter={updateStatus}
      />
      {isLoading ? (
        <SkeletonTable rows={6} />
      ) : isError ? (
        <ErrorState message="Your listings could not be loaded." onRetry={() => void refetch()} />
      ) : !rows.length ? (
        <EmptyState title="No listings found" description="Create a listing and an admin will review it before it goes live." actionLabel="Create listing" onAction={() => router.push("/dashboard/seller/listings/create")} />
      ) : (
        <>
          <div className="relative overflow-x-auto rounded-2xl bg-white ring-1 ring-line">
            <table className="w-full min-w-[720px] text-left text-[15px]">
              <thead>
                <tr className="border-b border-line text-sm text-ink-soft">
                  <th scope="col" className="px-4 py-3 font-semibold">Title</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Price</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Views</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Created</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((l) => (
                  <tr key={l._id}>
                    <td className="px-4 py-3">
                      {l.status === "active" ? (
                        <Link href={`/listings/${l._id}`} className="font-medium break-words hover:text-pine" title={l.title}>{l.title}</Link>
                      ) : (
                        // The public page only serves active listings, so
                        // pending/rejected/sold titles open the detail view.
                        <button type="button" onClick={() => setViewing(l)} className="font-medium break-words hover:text-pine" title={l.title}>{l.title}</button>
                      )}
                      {l.isFeatured ? <span className="ml-2 text-xs font-semibold text-marigold-dark">★ Featured</span> : null}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">{formatBDT(l.price)}</td>
                    <td className="px-4 py-3"><StatusBadge value={l.status} /></td>
                    <td className="px-4 py-3">{l.views}</td>
                    <td className="px-4 py-3 whitespace-nowrap">{formatDate(l.createdAt)}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="flex gap-2">
                        <Link href={`/dashboard/seller/listings/${l._id}/edit`} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-sm font-semibold ring-1 ring-line hover:bg-paper">
                          <Pencil className="h-4 w-4" aria-hidden /> Edit
                        </Link>
                        <button type="button" onClick={() => setToDelete(l._id)} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-rosewood ring-1 ring-rosewood/30 hover:bg-rosewood/5">
                          <Trash2 className="h-4 w-4" aria-hidden /> Delete
                        </button>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} totalPages={totalPages} onPage={setPage} />
        </>
      )}
      {viewing ? <ListingDetailModal key={viewing._id} listing={viewing} onClose={() => setViewing(null)} /> : null}
      <ConfirmDialog
        isOpen={Boolean(toDelete)}
        title="Delete this listing?"
        description="The listing will be removed from Bechedaw. This cannot be undone."
        confirmLabel="Delete listing"
        danger
        isPending={deleteMutation.isPending}
        onClose={() => setToDelete(null)}
        onConfirm={() => { if (toDelete) deleteMutation.mutate(toDelete); setToDelete(null); }}
      />
    </div>
  );
}

export default function SellerListingsPage() {
  return (
    <Suspense>
      <SellerListingsContent />
    </Suspense>
  );
}
