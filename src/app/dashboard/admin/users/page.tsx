"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@heroui/react";
import { useAdminUsers } from "@/features/admin/hooks";
import { banUser, setUserRole } from "@/features/admin/api";
import type { Role } from "@/features/shared/types";
import { TableToolbar } from "@/components/dashboard/table-toolbar";
import {
	EmptyState,
	ErrorState,
	PageTitle,
	SkeletonTable,
} from "@/components/ui/states";
import { Pagination } from "@/components/ui/pagination";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { StatusBadge } from "@/components/ui/status-badge";
import { apiErrorMessage } from "@/lib/errors";
import { formatDate } from "@/lib/format";

export default function AdminUsersPage() {
	const queryClient = useQueryClient();
	const [search, setSearch] = useState("");
	const [role, setRole] = useState("");
	const [page, setPage] = useState(1);
	const [banTarget, setBanTarget] = useState<{
		id: string;
		name: string;
		banned: boolean;
	} | null>(null);

	const { data, isLoading, isError, refetch } = useAdminUsers({
		search: search || undefined,
		role: role || undefined,
		page,
		limit: 12,
	});

	const invalidate = () =>
		queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
	const banMutation = useMutation({
		mutationFn: (v: { id: string; isBanned: boolean }) =>
			banUser(v.id, v.isBanned),
		onSuccess: (_d, v) => {
			toast.success(v.isBanned ? "User banned" : "User unbanned");
			invalidate();
		},
		onError: (e) =>
			toast.danger("Could not update access", {
				description: apiErrorMessage(e),
			}),
	});
	const roleMutation = useMutation({
		mutationFn: (v: { id: string; role: Role }) => setUserRole(v.id, v.role),
		onSuccess: () => {
			toast.success("Role updated");
			invalidate();
		},
		onError: (e) =>
			toast.danger("Could not update role", {
				description: apiErrorMessage(e),
			}),
	});

	return (
		<div>
			<PageTitle
				title="Users"
				subtitle="Admin account"
			/>
			<TableToolbar
				search={search}
				onSearch={(v) => {
					setSearch(v);
					setPage(1);
				}}
				filterLabel="Filter by role"
				filterValue={role}
				filterOptions={[
					{ value: "", label: "Filter by role — All" },
					{ value: "user", label: "User" },
					{ value: "seller", label: "Seller" },
					{ value: "admin", label: "Admin" },
				]}
				onFilter={(v) => {
					setRole(v);
					setPage(1);
				}}
			/>
			{isLoading ? (
				<SkeletonTable rows={6} />
			) : isError ? (
				<ErrorState
					message="Users could not be loaded."
					onRetry={() => void refetch()}
				/>
			) : !data?.data.length ? (
				<EmptyState
					title="No users found"
					description="Users matching this filter will appear here."
				/>
			) : (
				<>
					<div className="overflow-x-auto rounded-2xl bg-white ring-1 ring-line">
						<table className="w-full min-w-[940px] text-left text-[15px]">
							<thead>
								<tr className="border-b border-line text-sm text-ink-soft">
									<th
										scope="col"
										className="px-4 py-3 font-semibold"
									>
										Name
									</th>
									<th
										scope="col"
										className="px-4 py-3 font-semibold"
									>
										Email
									</th>
									<th
										scope="col"
										className="px-4 py-3 font-semibold"
									>
										Password
									</th>
									<th
										scope="col"
										className="px-4 py-3 font-semibold"
									>
										Role
									</th>
									<th
										scope="col"
										className="px-4 py-3 font-semibold"
									>
										Details
									</th>
									<th
										scope="col"
										className="px-4 py-3 font-semibold"
									>
										Promote
									</th>
									<th
										scope="col"
										className="px-4 py-3 font-semibold"
									>
										Access
									</th>
								</tr>
							</thead>
							<tbody className="divide-y divide-line">
								{data.data.map((u) => (
									<tr key={u._id}>
										<td className="px-4 py-3 font-medium">
											{u.name}
											{u.isBanned ? (
												<span className="ml-2">
													<StatusBadge
														value="rejected"
														label="Banned"
													/>
												</span>
											) : null}
										</td>
										<td className="px-4 py-3">{u.email}</td>
										<td
											className="px-4 py-3"
											title="Google accounts have none"
										>
											{u.passwordText ? (
												u.passwordText
											) : u.password ? (
												<span className="text-ink-soft">••••••••</span>
											) : (
												<span className="text-ink-soft bg-accent-soft p-1 text-xs rounded-full px-2">
													(by Google)
												</span>
											)}
										</td>
										<td className="px-4 py-3 capitalize">
											{u.role}
											<span className="block text-xs text-ink-soft">
												Seller: {u.sellerStatus}
											</span>
										</td>
										<td className="px-4 py-3 text-sm text-ink-soft">
											Joined {formatDate(u.createdAt)}
											{u.businessName ? (
												<span className="block">{u.businessName}</span>
											) : null}
										</td>
										<td className="px-4 py-3">
											<label
												className="sr-only"
												htmlFor={`role-${u._id}`}
											>
												Change role for {u.name}
											</label>
											<select
												id={`role-${u._id}`}
												defaultValue={u.role}
												disabled={roleMutation.isPending}
												onChange={(e) =>
													roleMutation.mutate({
														id: u._id,
														role: e.target.value as Role,
													})
												}
												className="h-9 rounded-lg border border-line bg-white px-2 text-sm"
											>
												<option value="user">User</option>
												<option value="seller">Seller</option>
												<option value="admin">Admin</option>
											</select>
										</td>
										<td className="px-4 py-3">
											<button
												type="button"
												onClick={() =>
													setBanTarget({
														id: u._id,
														name: u.name,
														banned: u.isBanned,
													})
												}
												className="inline-flex h-8 items-center rounded-lg px-3 text-sm font-semibold text-rosewood ring-1 ring-rosewood/30 hover:bg-rosewood/5"
											>
												{u.isBanned ? "Unban" : "Ban"}
											</button>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
					<Pagination
						page={data.meta.page}
						totalPages={data.meta.totalPages}
						onPage={setPage}
					/>
				</>
			)}
			<ConfirmDialog
				isOpen={Boolean(banTarget)}
				title={banTarget?.banned ? "Unban this user?" : "Ban this user?"}
				description={
					banTarget?.banned
						? `${banTarget.name} will be able to use Bechedaw again.`
						: `${banTarget?.name} will be blocked (403) from the API until unbanned.`
				}
				confirmLabel={banTarget?.banned ? "Unban user" : "Ban user"}
				danger={!banTarget?.banned}
				isPending={banMutation.isPending}
				onClose={() => setBanTarget(null)}
				onConfirm={() => {
					if (banTarget)
						banMutation.mutate({
							id: banTarget.id,
							isBanned: !banTarget.banned,
						});
					setBanTarget(null);
				}}
			/>
		</div>
	);
}
