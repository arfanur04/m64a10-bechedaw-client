"use client";

import { Fragment, Suspense, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@heroui/react";
import { useAdminUserDetail, useAdminUsers } from "@/features/admin/hooks";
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
import { Lightbox } from "@/components/ui/lightbox";
import { StatusBadge } from "@/components/ui/status-badge";
import { apiErrorMessage } from "@/lib/errors";
import { formatBDT, formatDate, shortOrderId } from "@/lib/format";
import { cn } from "@/lib/cn";

const ROLE_TONES: Record<Role, string> = {
	user: "bg-pine/10 text-pine ring-pine/30",
	seller: "bg-marigold/20 text-marigold-dark ring-marigold/50",
	admin: "bg-rosewood/10 text-rosewood ring-rosewood/30",
};

function AdminUsersContent() {
	const router = useRouter();
	const pathname = usePathname();
	const searchParams = useSearchParams();
	const queryClient = useQueryClient();
	const [search, setSearch] = useState("");
	// Role filter lives in the URL (?role=) so overview-card links, reloads
	// and Back keep it; invalid values are ignored (unfiltered).
	const rawRole = searchParams.get("role") ?? "";
	const role = (["user", "seller", "admin"] as string[]).includes(rawRole) ? rawRole : "";

	const [page, setPage] = useState(1);

	const updateRole = (v: string) => {
		setPage(1);
		const params = new URLSearchParams(searchParams.toString());
		if (v) params.set("role", v);
		else params.delete("role");
		const qs = params.toString();
		router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
	};
	const [banTarget, setBanTarget] = useState<{
		id: string;
		name: string;
		banned: boolean;
	} | null>(null);

	const [expanded, setExpanded] = useState<string | null>(null);
	// Immediate role selection per row (for the select color); cleared on
	// mutation error so the control snaps back to the server value.
	const [roleDraft, setRoleDraft] = useState<Partial<Record<string, Role>>>({});
	const [avatarPreview, setAvatarPreview] = useState<{ src: string; name: string } | null>(null);
	const { data: detail } = useAdminUserDetail(expanded);

	const { data, isLoading, isError, refetch } = useAdminUsers({
		search: search || undefined,
		role: role || undefined,
		page,
		limit: 12,
	});

	const invalidate = () =>
		queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
	// Immediate ban state per row (for instant Ban/Unban UI update); cleared
	// after the refetch on success, and on error so the row snaps back.
	const [banDraft, setBanDraft] = useState<Partial<Record<string, boolean>>>({});
	const clearBanDraft = (id: string) =>
		setBanDraft((prev) => {
			if (!(id in prev)) return prev;
			const next = { ...prev };
			delete next[id];
			return next;
		});
	const banMutation = useMutation({
		mutationFn: (v: { id: string; isBanned: boolean }) =>
			banUser(v.id, v.isBanned),
		onSuccess: async (_d, v) => {
			toast.success(v.isBanned ? "User banned" : "User unbanned");
			await invalidate();
			clearBanDraft(v.id);
		},
		onError: (e, v) => {
			clearBanDraft(v.id);
			toast.danger("Could not update access", {
				description: apiErrorMessage(e),
			});
		},
	});
	const roleMutation = useMutation({
		mutationFn: (v: { id: string; role: Role }) => setUserRole(v.id, v.role),
		onSuccess: () => {
			toast.success("Role updated");
			invalidate();
		},
		onError: (e, v) => {
			setRoleDraft((prev) => {
				const next = { ...prev };
				delete next[v.id];
				return next;
			});
			toast.danger("Could not update role", {
				description: apiErrorMessage(e),
			});
		},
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
				onFilter={updateRole}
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
					<div className="relative overflow-x-auto rounded-2xl bg-white ring-1 ring-line">
						<table className="w-full min-w-[820px] text-left text-[15px]">
							<thead>
								<tr className="border-b border-line text-sm text-ink-soft">
									<th scope="col" className="px-4 py-3 font-semibold">Avatar</th>
									<th scope="col" className="px-4 py-3 font-semibold">User</th>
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
									<Fragment key={u._id}><tr>
										<td className="px-4 py-3">
											{(u.profileImage ?? u.image) ? (
												<button
													type="button"
													onClick={() => setAvatarPreview({ src: (u.profileImage ?? u.image) as string, name: u.name })}
													aria-label={`View ${u.name}'s photo`}
													title="Preview image"
													className="block h-10 w-10 cursor-pointer overflow-hidden rounded-full ring-1 ring-line transition hover:ring-marigold"
												>
													{/* eslint-disable-next-line @next/next/no-img-element */}
													<img src={u.profileImage ?? u.image} alt={u.name} className="h-full w-full object-cover" />
												</button>
											) : (
												<span className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-ink font-heading text-sm font-bold text-marigold" aria-hidden>
													{u.name.slice(0, 1).toUpperCase()}
												</span>
											)}
										</td>
										<td className="px-4 py-3">
											<span className="block font-medium break-words">
												{u.name}
												{(banDraft[u._id] ?? u.isBanned) ? (
													<span className="ml-2">
														<StatusBadge
															value="rejected"
															label="Banned"
														/>
													</span>
												) : null}
											</span>
											<span className="block max-w-[240px] truncate text-sm text-ink-soft" title={u.email}>{u.email}</span>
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
												<span className="block break-words">{u.businessName}</span>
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
												value={roleDraft[u._id] ?? u.role}
												disabled={roleMutation.isPending}
												onChange={(e) => {
													const v = e.target.value as Role;
													setRoleDraft((prev) => ({ ...prev, [u._id]: v }));
													roleMutation.mutate({ id: u._id, role: v });
												}}
												className={cn("h-9 rounded-lg px-2 text-base font-semibold ring-1 sm:text-[15px]", ROLE_TONES[roleDraft[u._id] ?? u.role])}
											>
												<option value="user">User</option>
												<option value="seller">Seller</option>
												<option value="admin">Admin</option>
											</select>
										</td>
										<td className="px-4 py-3">
										<span className="flex flex-wrap gap-2">
											<button
												type="button"
												onClick={(e) => {
													const opening = expanded !== u._id;
													setExpanded(opening ? u._id : null);
													// The detail panel renders at the left edge of the wide
													// table; reset the sideways scroll so it is readable
													// on phones without scrolling the table.
													if (opening) e.currentTarget.closest<HTMLElement>(".overflow-x-auto")?.scrollTo({ left: 0 });
												}}
												className="inline-flex h-8 items-center rounded-lg px-3 text-sm font-semibold ring-1 ring-line hover:bg-paper"
											>
												{expanded === u._id ? "Hide" : "View"}
											</button>
											{u.role !== "admin" ? (
												<button
													type="button"
													disabled={banMutation.isPending}
													onClick={() =>
														setBanTarget({
															id: u._id,
															name: u.name,
															banned: banDraft[u._id] ?? u.isBanned,
														})
													}
													className="inline-flex h-8 items-center rounded-lg px-3 text-sm font-semibold text-rosewood ring-1 ring-rosewood/30 hover:bg-rosewood/5"
												>
													{(banDraft[u._id] ?? u.isBanned) ? "Unban" : "Ban"}
												</button>
											) : null}
										</span>
									</td>
									</tr>
									{expanded === u._id ? (
										<tr className="bg-paper">
											<td colSpan={6} className="px-4 py-4">
												{detail && expanded === detail.user._id ? (
													<div className="grid max-w-[min(100%,calc(100vw-4rem))] grid-cols-1 gap-5 text-sm sm:max-w-[min(100%,calc(100vw-5rem))] lg:grid-cols-[280px_1fr] lg:max-w-[min(100%,calc(100vw-21.25rem))]">
														<div className="min-w-0">
															<p className="font-heading font-semibold">Profile</p>
															<dl className="mt-2 space-y-1.5 text-ink-soft">
																<div><dt className="inline font-semibold text-ink">Name: </dt><dd className="inline break-all">{detail.user.name}</dd></div>
																<div><dt className="inline font-semibold text-ink">Email: </dt><dd className="inline break-all">{detail.user.email}</dd></div>
																<div><dt className="inline font-semibold text-ink">Phone: </dt><dd className="inline">{detail.user.phone ?? "—"}</dd></div>
																<div><dt className="inline font-semibold text-ink">Address: </dt><dd className="inline break-words">{detail.user.address ?? "—"}</dd></div>
																<div><dt className="inline font-semibold text-ink">Business: </dt><dd className="inline break-words">{detail.user.businessName ?? "—"}{detail.user.businessDescription ? " · " + detail.user.businessDescription : ""}</dd></div>
																<div><dt className="inline font-semibold text-ink">Role: </dt><dd className="inline capitalize">{detail.user.role} · Seller: {detail.user.sellerStatus}</dd></div>
																<div><dt className="inline font-semibold text-ink">Access: </dt><dd className="inline">{(banDraft[detail.user._id] ?? detail.user.isBanned) ? "Banned" : "Active"}</dd></div>
																<div><dt className="inline font-semibold text-ink">Joined: </dt><dd className="inline">{formatDate(detail.user.createdAt)}</dd></div>
																<div><dt className="inline font-semibold text-ink">Wishlist: </dt><dd className="inline">{detail.user.wishlist?.length ?? 0} items</dd></div>
															</dl>
														</div>
														<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
															<div className="min-w-0">
																<p className="font-heading font-semibold">Purchases ({detail.purchases.length})</p>
																{detail.purchases.length ? (
																	<ul className="mt-2 space-y-2">
																		{detail.purchases.map((o) => (
																			<li key={o._id} className="break-words">
																				<span className="font-medium">{shortOrderId(o._id)}</span> {o.listingSnapshot.title} · {formatBDT(o.amount)} <StatusBadge value={o.paymentStatus} /> <StatusBadge value={o.status} /> <span className="text-ink-soft">{formatDate(o.createdAt)}</span>
																			</li>
																		))}
																	</ul>
																) : (
																	<p className="mt-2 text-ink-soft">No purchases</p>
																)}
															</div>
															<div className="min-w-0">
																<p className="font-heading font-semibold">Sales ({detail.sales.length})</p>
																{detail.sales.length ? (
																	<ul className="mt-2 space-y-2">
																		{detail.sales.map((o) => (
																			<li key={o._id} className="break-words">
																				<span className="font-medium">{shortOrderId(o._id)}</span> {o.listingSnapshot.title} · {formatBDT(o.amount)} <StatusBadge value={o.paymentStatus} /> <StatusBadge value={o.status} /> <span className="text-ink-soft">{formatDate(o.createdAt)}</span>
																			</li>
																		))}
																	</ul>
																) : (
																	<p className="mt-2 text-ink-soft">No sales</p>
																)}
															</div>
														</div>
													</div>
												) : (
													<p className="text-sm text-ink-soft">Loading user details…</p>
												)}
											</td>
										</tr>
									) : null}
								</Fragment>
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
			{avatarPreview ? (
				<Lightbox label={avatarPreview.name} onClose={() => setAvatarPreview(null)}>
					{/* eslint-disable-next-line @next/next/no-img-element */}
					<img src={avatarPreview.src} alt={avatarPreview.name} className="max-h-[88vh] w-auto max-w-full rounded-xl object-contain" />
				</Lightbox>
			) : null}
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
					if (banTarget) {
						setBanDraft((prev) => ({ ...prev, [banTarget.id]: !banTarget.banned }));
						banMutation.mutate({
							id: banTarget.id,
							isBanned: !banTarget.banned,
						});
					}
					setBanTarget(null);
				}}
			/>
		</div>
	);
}

export default function AdminUsersPage() {
	return (
		<Suspense>
			<AdminUsersContent />
		</Suspense>
	);
}
