"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@heroui/react";
import { useSellerApplications, useAdminUsers } from "@/features/admin/hooks";
import { banUser, deleteSellerApplication, reviewSellerApplication } from "@/features/admin/api";
import { TableToolbar } from "@/components/dashboard/table-toolbar";
import { EmptyState, ErrorState, PageTitle, SkeletonTable } from "@/components/ui/states";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { StatusBadge } from "@/components/ui/status-badge";
import { AppButton } from "@/components/ui/button";
import { apiErrorMessage } from "@/lib/errors";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/cn";

const STATUS_TONES: Record<string, string> = {
  pending: "bg-marigold/20 text-ink ring-marigold/50",
  approved: "bg-pine/10 text-pine ring-pine/30",
  rejected: "bg-rosewood/10 text-rosewood ring-rosewood/30",
};
import { NidThumbnail } from "@/components/dashboard/nid-thumbnail";

export default function AdminSellersPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [decision, setDecision] = useState<{ id: string; business: string; value: "approved" | "rejected" | "pending" | "deleted" } | null>(null);
  const [banTarget, setBanTarget] = useState<{ userId: string; name: string; banned: boolean } | null>(null);
  // Immediate ban state per owner (for instant Ban/Unban UI update); cleared
  // after the refetch on success, and on error so the row snaps back.
  const [banDraft, setBanDraft] = useState<Partial<Record<string, boolean>>>({});
  const clearBanDraft = (id: string) =>
    setBanDraft((prev) => {
      if (!(id in prev)) return prev;
      const next = { ...prev };
      delete next[id];
      return next;
    });
  // Immediate status selection per row (for instant UI update); cleared on
  // cancel/error so the control snaps back to the server value.
  const [statusDraft, setStatusDraft] = useState<Partial<Record<string, string>>>({});
  const clearStatusDraft = (id: string) =>
    setStatusDraft((prev) => {
      if (!(id in prev)) return prev;
      const next = { ...prev };
      delete next[id];
      return next;
    });

  const { data: applications, isLoading, isError, refetch } = useSellerApplications({ search: search || undefined, status: status || undefined });
  const usersQuery = useAdminUsers({ page: 1, limit: 100 });
  const owners = useMemo(() => {
    const map = new Map<string, { name: string; email: string; isBanned: boolean }>();
    for (const u of usersQuery.data?.data ?? []) map.set(u._id, { name: u.name, email: u.email, isBanned: u.isBanned });
    return map;
  }, [usersQuery.data]);

  const reviewMutation = useMutation({
    mutationFn: (v: { id: string; decision: "approved" | "rejected" | "pending" }) => reviewSellerApplication(v.id, v.decision),
    onSuccess: async (_d, v) => {
      toast.success(v.decision === "approved" ? "Seller approved" : v.decision === "rejected" ? "Application rejected" : "Application reopened");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin", "seller-applications"] }),
        queryClient.invalidateQueries({ queryKey: ["admin", "users"] }),
      ]);
      clearStatusDraft(v.id);
    },
    onError: (e, v) => {
      clearStatusDraft(v.id);
      toast.danger("Could not review application", { description: apiErrorMessage(e) });
    },
  });
  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["admin", "seller-applications"] });
    queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
  };
  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteSellerApplication(id),
    onSuccess: () => { toast.success("Application deleted"); invalidate(); },
    onError: (e) => toast.danger("Could not delete application", { description: apiErrorMessage(e) }),
  });
  const banMutation = useMutation({
    mutationFn: (v: { id: string; isBanned: boolean }) => banUser(v.id, v.isBanned),
    onSuccess: async (_d, v) => {
      toast.success(v.isBanned ? "Seller banned" : "Seller unbanned");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin", "seller-applications"] }),
        queryClient.invalidateQueries({ queryKey: ["admin", "users"] }),
      ]);
      clearBanDraft(v.id);
    },
    onError: (e, v) => { clearBanDraft(v.id); toast.danger("Could not update ban", { description: apiErrorMessage(e) }); },
  });

  const rows = applications ?? [];

  // Confirm before access-removing changes (approved -> anything else) and before
  // any move to Rejected. The draft updates the select instantly; cancelling the
  // confirmation or a failed request clears it, snapping back to the server value.
  const onStatusChange = (a: { _id: string; businessName: string; status: string }, next: string) => {
    if (next === a.status) return;
    setStatusDraft((prev) => ({ ...prev, [a._id]: next }));
    const value = next as "approved" | "rejected" | "pending";
    const removesAccess = a.status === "approved" && next !== "approved";
    if (next === "rejected" || removesAccess) {
      setDecision({ id: a._id, business: a.businessName, value });
    } else {
      reviewMutation.mutate({ id: a._id, decision: value });
    }
  };

  return (
    <div>
      <PageTitle title="Sellers" subtitle="Admin account" />
      <TableToolbar
        search={search}
        onSearch={setSearch}
        filterLabel="Filter by status"
        filterValue={status}
        filterOptions={[
          { value: "", label: "Filter by status — All" },
          { value: "pending", label: "Pending" },
          { value: "approved", label: "Approved" },
          { value: "rejected", label: "Rejected" },
        ]}
        onFilter={setStatus}
      />
      {isLoading ? (
        <SkeletonTable rows={6} />
      ) : isError ? (
        <ErrorState message="Seller applications could not be loaded." onRetry={() => void refetch()} />
      ) : !rows.length ? (
        <EmptyState title="No applications found" description="Seller applications matching this filter will appear here." />
      ) : (
        <div className="relative overflow-x-auto rounded-2xl bg-white ring-1 ring-line">
          <table className="w-full min-w-[960px] text-left text-[15px]">
            <thead>
              <tr className="border-b border-line text-sm text-ink-soft">
                <th scope="col" className="px-4 py-3 font-semibold">Business</th>
                <th scope="col" className="px-4 py-3 font-semibold">Owner</th>
                <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                <th scope="col" className="px-4 py-3 font-semibold">Applied</th>
                <th scope="col" className="px-4 py-3 font-semibold">NID</th>
                <th scope="col" className="px-4 py-3 font-semibold">Review</th>
                <th scope="col" className="px-4 py-3 font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((a) => {
                const owner = owners.get(a.userId);
                return (
                  <tr key={a._id}>
                    <td className="max-w-[240px] px-4 py-3">
                      <span className="font-medium break-words line-clamp-2" title={a.businessName}>{a.businessName}</span>
                      {a.businessDescription ? <span className="mt-0.5 text-sm break-words text-ink-soft line-clamp-2" title={a.businessDescription}>{a.businessDescription}</span> : null}
                    </td>
                    <td className="px-4 py-3">{owner ? <><span className="block">{owner.name}</span><span className="block max-w-[240px] truncate text-sm text-ink-soft" title={owner.email}>{owner.email}</span></> : a.userId.slice(-8)}</td>
                    <td className="px-4 py-3">
                      <span className="flex flex-wrap items-center gap-2">
                        <select
                          value={statusDraft[a._id] ?? a.status}
                          disabled={reviewMutation.isPending}
                          onChange={(e) => onStatusChange(a, e.target.value)}
                          className={cn("h-9 rounded-lg px-2 text-base font-semibold ring-1 sm:text-[15px]", STATUS_TONES[statusDraft[a._id] ?? a.status] ?? "bg-white text-ink ring-line")}
                          aria-label={`Status for ${a.businessName}`}
                        >
                          <option value="pending">Pending</option>
                          <option value="approved">Approved</option>
                          <option value="rejected">Rejected</option>
                        </select>
                        {(banDraft[a.userId] ?? owner?.isBanned) ? <StatusBadge value="rejected" label="Banned" /> : null}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">{formatDate(a.createdAt)}</td>
                    <td className="px-4 py-3">{a.hasNidDocument ? <NidThumbnail applicationId={a._id} name={a.businessName} /> : <span className="text-ink-soft">—</span>}</td>
                    <td className="px-4 py-3">
                      <span className="flex flex-wrap items-center gap-2">
                        <AppButton size="sm" variant="danger" onPress={() => setDecision({ id: a._id, business: a.businessName, value: "deleted" })}>Delete</AppButton>
                        {a.status === "approved" && owner ? (
                          (banDraft[a.userId] ?? owner.isBanned) ? (
                            <AppButton size="sm" variant="secondary" isDisabled={banMutation.isPending} onPress={() => setBanTarget({ userId: a.userId, name: owner.name, banned: true })}>Unban</AppButton>
                          ) : (
                            <AppButton size="sm" variant="danger" isDisabled={banMutation.isPending} onPress={() => setBanTarget({ userId: a.userId, name: owner.name, banned: false })}>Ban</AppButton>
                          )
                        ) : null}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <Link href={`/dashboard/admin/listings?sellerId=${a.userId}${owner?.name ? `&sellerName=${encodeURIComponent(owner.name)}` : ""}`} className="font-semibold whitespace-nowrap text-pine hover:underline">View listings</Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <ConfirmDialog
        isOpen={Boolean(decision)}
        title={decision?.value === "approved" ? "Approve this seller?" : decision?.value === "rejected" ? "Reject this application?" : decision?.value === "pending" ? "Reopen this application?" : "Delete this application?"}
        description={
          decision?.value === "approved"
            ? `${decision?.business} will become an approved seller and can list items.`
            : decision?.value === "rejected"
              ? `${decision?.business} will not be able to sell on Bechedaw.`
              : decision?.value === "pending"
                ? `${decision?.business} will move back to pending review and lose seller access. The owner will be notified.`
                : `${decision?.business} will be removed from seller applications and its owner will become a buyer again (they can apply later).`
        }
        confirmLabel={decision?.value === "approved" ? "Approve seller" : decision?.value === "rejected" ? "Reject application" : decision?.value === "pending" ? "Reopen application" : "Delete application"}
        danger={decision?.value !== "approved"}
        isPending={decision?.value === "deleted" ? deleteMutation.isPending : reviewMutation.isPending}
        onClose={() => { if (decision) clearStatusDraft(decision.id); setDecision(null); }}
        onConfirm={() => {
          if (!decision) return;
          if (decision.value === "deleted") deleteMutation.mutate(decision.id);
          else reviewMutation.mutate({ id: decision.id, decision: decision.value });
          setDecision(null);
        }}
      />
      <ConfirmDialog
        isOpen={Boolean(banTarget)}
        title={banTarget?.banned ? "Unban this seller?" : "Ban this seller?"}
        description={banTarget?.banned ? `${banTarget.name} will be able to use Bechedaw again.` : `${banTarget?.name} will be blocked (403) from the API until unbanned.`}
        confirmLabel={banTarget?.banned ? "Unban seller" : "Ban seller"}
        danger={!banTarget?.banned}
        isPending={banMutation.isPending}
        onClose={() => setBanTarget(null)}
        onConfirm={() => { if (banTarget) { setBanDraft((prev) => ({ ...prev, [banTarget.userId]: !banTarget.banned })); banMutation.mutate({ id: banTarget.userId, isBanned: !banTarget.banned }); } setBanTarget(null); }}
      />
    </div>
  );
}
