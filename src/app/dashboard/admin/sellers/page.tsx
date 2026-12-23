"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@heroui/react";
import { useSellerApplications, useAdminUsers } from "@/features/admin/hooks";
import { reviewSellerApplication } from "@/features/admin/api";
import { TableToolbar } from "@/components/dashboard/table-toolbar";
import { EmptyState, ErrorState, PageTitle, SkeletonTable } from "@/components/ui/states";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { StatusBadge } from "@/components/ui/status-badge";
import { AppButton } from "@/components/ui/button";
import { apiErrorMessage } from "@/lib/errors";
import { formatDate } from "@/lib/format";

export default function AdminSellersPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [decision, setDecision] = useState<{ id: string; business: string; value: "approved" | "rejected" } | null>(null);

  const { data: applications, isLoading, isError, refetch } = useSellerApplications();
  const usersQuery = useAdminUsers({ page: 1, limit: 100 });
  const owners = useMemo(() => {
    const map = new Map<string, { name: string; email: string }>();
    for (const u of usersQuery.data?.data ?? []) map.set(u._id, { name: u.name, email: u.email });
    return map;
  }, [usersQuery.data]);

  const reviewMutation = useMutation({
    mutationFn: (v: { id: string; decision: "approved" | "rejected" }) => reviewSellerApplication(v.id, v.decision),
    onSuccess: (_d, v) => {
      toast.success(v.decision === "approved" ? "Seller approved" : "Application rejected");
      queryClient.invalidateQueries({ queryKey: ["admin", "seller-applications"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
    },
    onError: (e) => toast.danger("Could not review application", { description: apiErrorMessage(e) }),
  });

  const rows = (applications ?? []).filter((a) => {
    if (status && a.status !== status) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    const owner = owners.get(a.userId);
    return a.businessName.toLowerCase().includes(q) || (owner?.name.toLowerCase().includes(q) ?? false) || (owner?.email.toLowerCase().includes(q) ?? false) || a.userId.toLowerCase().includes(q);
  });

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
        <div className="overflow-x-auto rounded-2xl bg-white ring-1 ring-line">
          <table className="w-full min-w-[860px] text-left text-[15px]">
            <thead>
              <tr className="border-b border-line text-sm text-ink-soft">
                <th scope="col" className="px-4 py-3 font-semibold">Business</th>
                <th scope="col" className="px-4 py-3 font-semibold">Owner</th>
                <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                <th scope="col" className="px-4 py-3 font-semibold">Applied</th>
                <th scope="col" className="px-4 py-3 font-semibold">Review</th>
                <th scope="col" className="px-4 py-3 font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((a) => {
                const owner = owners.get(a.userId);
                return (
                  <tr key={a._id}>
                    <td className="px-4 py-3">
                      <span className="block font-medium">{a.businessName}</span>
                      {a.businessDescription ? <span className="block text-sm text-ink-soft">{a.businessDescription}</span> : null}
                    </td>
                    <td className="px-4 py-3">{owner ? <><span className="block">{owner.name}</span><span className="block text-sm text-ink-soft">{owner.email}</span></> : a.userId.slice(-8)}</td>
                    <td className="px-4 py-3"><StatusBadge value={a.status} /></td>
                    <td className="px-4 py-3 whitespace-nowrap">{formatDate(a.createdAt)}</td>
                    <td className="px-4 py-3">
                      {a.status === "pending" ? (
                        <span className="flex flex-wrap gap-2">
                          <AppButton size="sm" onPress={() => setDecision({ id: a._id, business: a.businessName, value: "approved" })}>Approve</AppButton>
                          <AppButton size="sm" variant="danger" onPress={() => setDecision({ id: a._id, business: a.businessName, value: "rejected" })}>Reject</AppButton>
                        </span>
                      ) : (
                        <span className="text-sm text-ink-soft">Reviewed {a.reviewedAt ? formatDate(a.reviewedAt) : ""}</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Link href="/dashboard/admin/listings" className="font-semibold whitespace-nowrap text-pine hover:underline">View listings</Link>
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
        title={decision?.value === "approved" ? "Approve this seller?" : "Reject this application?"}
        description={decision?.value === "approved" ? `${decision?.business} will become an approved seller and can list items.` : `${decision?.business} will not be able to sell on Bechedaw.`}
        confirmLabel={decision?.value === "approved" ? "Approve seller" : "Reject application"}
        danger={decision?.value === "rejected"}
        isPending={reviewMutation.isPending}
        onClose={() => setDecision(null)}
        onConfirm={() => { if (decision) reviewMutation.mutate({ id: decision.id, decision: decision.value }); setDecision(null); }}
      />
    </div>
  );
}
