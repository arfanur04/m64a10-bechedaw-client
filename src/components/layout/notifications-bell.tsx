"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Bell } from "lucide-react";
import { toast } from "@heroui/react";
import {
	useNotifications,
	useUnreadCount,
} from "@/features/notifications/hooks";
import {
	markAllNotificationsRead,
	markNotificationRead,
	resolveNotificationLink,
} from "@/features/notifications/api";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/cn";

export function NotificationsBell({ role }: { role?: string }) {
	const [open, setOpen] = useState(false);
	const bellRef = useRef<HTMLDivElement>(null);

	// Close on outside click/touch (pointerdown covers both).
	useEffect(() => {
		if (!open) return;
		const onPointerDown = (e: PointerEvent) => {
			if (bellRef.current && !bellRef.current.contains(e.target as Node))
				setOpen(false);
		};
		document.addEventListener("pointerdown", onPointerDown);
		return () => document.removeEventListener("pointerdown", onPointerDown);
	}, [open]);
	// Position the panel with viewport-fixed coordinates, clamped to the
	// viewport: anchoring `right-0` to the bell overflows off-screen on
	// mobile because the account avatar sits to the bell's right.
	const [panelStyle, setPanelStyle] = useState<{ top: number; left: number; width: number } | null>(null);
	useEffect(() => {
		if (!open) return;
		const update = () => {
			const rect = bellRef.current?.getBoundingClientRect();
			if (!rect) return;
			const width = Math.min(window.innerWidth * 0.92, 360);
			const left = Math.min(Math.max(8, rect.right - width), Math.max(8, window.innerWidth - width - 8));
			setPanelStyle({ top: rect.bottom + 8, left, width });
		};
		update();
		window.addEventListener("resize", update);
		window.addEventListener("scroll", update, true);
		return () => {
			window.removeEventListener("resize", update);
			window.removeEventListener("scroll", update, true);
		};
	}, [open]);

	const router = useRouter();
	const queryClient = useQueryClient();
	const { data: notifications } = useNotifications();
	const { data: unread } = useUnreadCount();
	const count = unread?.count ?? 0;

	const refresh = () => {
		queryClient.invalidateQueries({ queryKey: ["notifications"] });
	};

	const onItemClick = async (id: string, link?: string) => {
		try {
			await markNotificationRead(id);
			refresh();
		} catch {
			// still navigate to the linked page
		}
		setOpen(false);
		router.push(resolveNotificationLink(link, role));
	};

	const onMarkAll = async () => {
		try {
			await markAllNotificationsRead();
			refresh();
			toast.success("All notifications marked as read");
		} catch (e) {
			toast.danger(
				e instanceof Error ? e.message : "Could not update notifications",
			);
		}
	};

	return (
		<div
			className="relative"
			ref={bellRef}
		>
			<button
				type="button"
				aria-label={count ? `${count} unread notifications` : "Notifications"}
				onClick={() => setOpen((v) => !v)}
				className="relative inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white ring-1 ring-line transition hover:bg-paper"
			>
				<Bell
					className="h-5 w-5"
					aria-hidden
				/>
				{count > 0 ? (
					<span className="absolute -top-1 -right-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-rosewood px-1 text-[11px] font-bold text-white">
						{count > 9 ? "9+" : count}
					</span>
				) : null}
			</button>
			{open && panelStyle ? (
				<>
					<div style={{ top: panelStyle.top, left: panelStyle.left, width: panelStyle.width }} className="fixed z-50 flex max-h-[80dvh] flex-col overflow-hidden rounded-2xl bg-white shadow-xl ring-1 ring-line">
						<div className="flex shrink-0 items-center justify-between border-b border-line px-4 py-3">
							<p className="font-heading font-semibold">Notifications</p>
							{count > 0 ? (
								<button
									type="button"
									onClick={onMarkAll}
									className="text-sm font-medium text-pine hover:underline"
								>
									Mark all read
								</button>
							) : null}
						</div>
						<div className="min-h-0 flex-1 overflow-y-auto">
							{!notifications?.length ? (
								<p className="px-4 py-8 text-center text-sm text-ink-soft">
									No notifications yet.
								</p>
							) : (
								notifications.slice(0, 20).map((n) => (
									<button
										key={n._id}
										type="button"
										onClick={() => onItemClick(n._id, n.link)}
										className="flex w-full gap-3 px-4 py-3 text-left transition hover:bg-paper"
									>
										<span
											className={cn(
												"mt-1.5 h-2 w-2 shrink-0 rounded-full",
												n.isRead ? "bg-line" : "bg-marigold",
											)}
										/>
										<span>
											<span className="block text-sm break-words">{n.message}</span>
											<span className="mt-0.5 block text-xs text-ink-soft">
												{formatDate(n.createdAt)}
											</span>
										</span>
									</button>
								))
							)}
						</div>
						<Link
							href={resolveNotificationLink(undefined, role)}
							onClick={() => setOpen(false)}
							className="block shrink-0 border-t border-line px-4 py-2.5 text-center text-sm font-medium text-pine hover:bg-paper"
						>
							Open dashboard
						</Link>
					</div>
				</>
			) : null}
		</div>
	);
}
