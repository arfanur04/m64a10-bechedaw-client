"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, Search, X } from "lucide-react";
import { toast } from "@heroui/react";
import { signOut, useSession } from "@/lib/auth-client";
import { clearTokenCache } from "@/lib/api-client";
import { useMe } from "@/features/users/hooks";
import { PriceTag } from "@/components/ui/price-tag";
import { Logo } from "@/components/layout/logo";
import { NotificationsBell } from "@/components/layout/notifications-bell";
import { cn } from "@/lib/cn";
import { safeInternalPath } from "@/features/auth/return-path";

const LINKS = [
	{ href: "/", label: "Home" },
	{ href: "/listings", label: "Browse" },
	{ href: "/categories", label: "Categories" },
	{ href: "/about", label: "About" },
	{ href: "/contact", label: "Contact" },
];

const ROLE_BADGES: Record<string, { label: string; className: string }> = {
	admin: {
		label: "Admin",
		className: "bg-rosewood/10 text-rosewood ring-rosewood/30",
	},
	seller: {
		label: "Seller",
		className: "bg-marigold/20 text-marigold-dark ring-marigold/50",
	},
	user: { label: "User", className: "bg-pine/10 text-pine ring-pine/30" },
};

export function dashboardPathForRole(role: string | undefined): string {
	if (role === "admin") return "/dashboard/admin";
	if (role === "seller") return "/dashboard/seller";
	return "/dashboard/user";
}

export function Navbar() {
	const router = useRouter();
	const pathname = usePathname() ?? "";
	const isLinkActive = (href: string) =>
		href === "/"
			? pathname === "/"
			: pathname === href || pathname.startsWith(`${href}/`);
	const { data: session } = useSession();
	const { data: me } = useMe();
	const [menuOpen, setMenuOpen] = useState(false);
	const menuRef = useRef<HTMLDivElement>(null);

	// Close the account menu on outside click/touch (pointerdown covers both).
	useEffect(() => {
		if (!menuOpen) return;
		const onPointerDown = (e: PointerEvent) => {
			if (menuRef.current && !menuRef.current.contains(e.target as Node))
				setMenuOpen(false);
		};
		document.addEventListener("pointerdown", onPointerDown);
		return () => document.removeEventListener("pointerdown", onPointerDown);
	}, [menuOpen]);
	const [mobileOpen, setMobileOpen] = useState(false);
	const [query, setQuery] = useState("");
	const user = session?.user;
	const role = me?.role ?? (user as { role?: string } | undefined)?.role;
	const sellerStatus = me?.sellerStatus ?? (user as { sellerStatus?: string } | undefined)?.sellerStatus;
	const dashboardPath = dashboardPathForRole(role);
	// Arriving at login from another page returns there after login; from
	// home or an auth page there is nothing to return to.
	const currentPath = safeInternalPath(pathname);
	const loginHref = currentPath && currentPath !== "/" ? `/login?callbackUrl=${encodeURIComponent(currentPath)}` : "/login";
	const ordersPath =
		role === "admin"
			? "/dashboard/admin/orders"
			: role === "seller"
				? "/dashboard/seller/purchases"
				: "/dashboard/user/orders";
	const ordersLabel =
		role === "admin"
			? "Orders"
			: role === "seller"
				? "My purchases"
				: "My orders";
	const profilePath =
		role === "admin"
			? "/dashboard/admin/profile"
			: role === "seller"
				? "/dashboard/seller/profile"
				: "/dashboard/user/profile";

	const submitSearch = (e: React.FormEvent) => {
		e.preventDefault();
		const params = new URLSearchParams();
		if (query.trim()) params.set("search", query.trim());
		router.push(params.toString() ? `/listings?${params}` : "/listings");
		setMobileOpen(false);
	};

	const onLogout = async () => {
		await signOut();
		clearTokenCache();
		toast.success("Logged out");
		router.push("/");
		router.refresh();
	};

	// Role badge in the navbar (dashboard pages already show the account type).
	const roleBadge =
		user && role && !pathname.startsWith("/dashboard")
			? ROLE_BADGES[role]
			: undefined;
	const avatarUrl = me?.profileImage ?? me?.image ?? user?.image ?? undefined;
	const displayName = me?.name ?? user?.name ?? "Account";

	return (
		<header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur">
			<div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-3 sm:gap-4 sm:px-6">
				<Logo />
				<nav
					className="ml-4 hidden items-center gap-5 xl:flex"
					aria-label="Primary"
				>
					{LINKS.map((l) => (
						<Link
							key={l.href}
							href={l.href}
							aria-current={isLinkActive(l.href) ? "page" : undefined}
							className={cn(
								"relative text-[15px] font-medium transition after:absolute after:-bottom-1 after:left-0 after:h-[2px] after:w-full after:origin-left after:scale-x-0 after:bg-marigold after:transition-transform after:duration-300",
								isLinkActive(l.href)
									? "font-semibold text-marigold after:scale-x-100"
									: "text-ink-soft hover:text-ink hover:after:scale-x-100",
							)}
						>
							{l.label}
						</Link>
					))}
				</nav>
				<form
					onSubmit={submitSearch}
					className="ml-auto hidden min-w-0 flex-1 max-w-xs items-center md:flex"
					role="search"
				>
					<label className="relative w-full">
						<span className="sr-only">Search listings</span>
						<Search
							className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink/40"
							aria-hidden
						/>
						<input
							value={query}
							onChange={(e) => setQuery(e.target.value)}
							placeholder="Search phones, tables, bikes"
							className="h-10 w-full rounded-full border border-line bg-paper pr-3 pl-9 text-base outline-none focus:border-marigold focus:ring-2 focus:ring-marigold/40 sm:text-[15px]"
						/>
					</label>
				</form>
				<div className="ml-auto flex items-center gap-1.5 sm:gap-2 md:ml-0">
					{!user ? (
						<>
							<Link
								href={loginHref}
								className="hidden rounded-xl px-3 py-2 text-[15px] font-semibold hover:bg-paper sm:block"
							>
								Log in
							</Link>
							<Link
								href="/register"
								className="hidden rounded-xl bg-marigold px-4 py-2 text-[15px] font-semibold text-ink transition hover:bg-marigold-dark sm:block"
							>
								Register
							</Link>
						</>
					) : (
						<>
							{roleBadge ? (
								<span
									className={cn(
										// Hidden below sm: the role is in the avatar menu, and the
										// badge crowds the logged-in header on phones.
										"hidden items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 sm:inline-flex",
										roleBadge.className,
									)}
								>
									{roleBadge.label}
								</span>
							) : null}
							<NotificationsBell role={role} />
							<div
								className="relative"
								ref={menuRef}
							>
								<button
									type="button"
									aria-label="Account menu"
									aria-haspopup="menu"
									aria-expanded={menuOpen}
									onClick={() => setMenuOpen((v) => !v)}
									className="flex h-10 w-10 cursor-pointer items-center justify-center overflow-hidden rounded-full bg-ink font-heading text-sm font-bold text-marigold ring-2 ring-marigold/60"
								>
									{avatarUrl ? (
										// eslint-disable-next-line @next/next/no-img-element
										<img
											src={avatarUrl}
											alt={displayName}
											className="h-full w-full object-cover"
										/>
									) : (
										displayName.slice(0, 1).toUpperCase()
									)}
								</button>
								{menuOpen ? (
									<>
										<div
											role="menu"
											className="absolute right-0 z-50 mt-2 w-56 max-w-[calc(100vw-1rem)] overflow-hidden rounded-2xl bg-white py-2 shadow-xl ring-1 ring-line"
										>
											<p className="truncate px-4 pt-2 pb-1 text-sm font-semibold">
												{roleBadge?.label ? `${displayName} (${roleBadge.label})` : displayName}
											</p>
											<p className="truncate px-4 pb-2 text-xs text-ink-soft">
												{me?.email ?? user?.email ?? ""}
											</p>
											<MenuLink
												href={dashboardPath}
												label="Dashboard"
												onClick={() => setMenuOpen(false)}
											/>
											{role === "seller" ? (
												<MenuLink
													href="/dashboard/seller/listings"
													label="My listings"
													onClick={() => setMenuOpen(false)}
												/>
											) : null}
											{role === "user" || role === "seller" ? (
												<MenuLink
													href={role === "seller" && sellerStatus === "approved" ? "/dashboard/seller/wishlist" : "/dashboard/user/wishlist"}
													label="My wishlist"
													onClick={() => setMenuOpen(false)}
												/>
											) : null}
											<MenuLink
												href={ordersPath}
												label={ordersLabel}
												onClick={() => setMenuOpen(false)}
											/>
											<MenuLink
												href={profilePath}
												label="Profile"
												onClick={() => setMenuOpen(false)}
											/>
											<button
												type="button"
												role="menuitem"
												onClick={onLogout}
												className="block w-full px-4 py-2 text-left text-[15px] text-rosewood hover:bg-paper"
											>
												Log out
											</button>
										</div>
									</>
								) : null}
							</div>
						</>
					)}
					<button
						type="button"
						aria-label={mobileOpen ? "Close menu" : "Open menu"}
						aria-expanded={mobileOpen}
						onClick={() => setMobileOpen((v) => !v)}
						className="inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-paper xl:hidden"
					>
						{mobileOpen ? (
							<X
								className="h-5 w-5"
								aria-hidden
							/>
						) : (
							<Menu
								className="h-5 w-5"
								aria-hidden
							/>
						)}
					</button>
				</div>
			</div>
			{mobileOpen ? (
				<div className="border-t border-line bg-white px-4 pt-3 pb-5 xl:hidden">
					<form
						onSubmit={submitSearch}
						className="mb-3 md:hidden"
						role="search"
					>
						<label className="relative block">
							<span className="sr-only">Search listings</span>
							<Search
								className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink/40"
								aria-hidden
							/>
							<input
								value={query}
								onChange={(e) => setQuery(e.target.value)}
								placeholder="Search phones, tables, bikes"
								className="h-11 w-full rounded-xl border border-line bg-paper pr-3 pl-9 text-base outline-none focus:border-marigold focus:ring-2 focus:ring-marigold/40 sm:text-[15px]"
							/>
						</label>
					</form>
					<nav
						className="grid gap-1"
						aria-label="Mobile"
					>
						{LINKS.map((l) => (
							<Link
								key={l.href}
								href={l.href}
								aria-current={isLinkActive(l.href) ? "page" : undefined}
								onClick={() => setMobileOpen(false)}
								className={cn(
									"relative rounded-xl px-3 py-2.5 font-medium transition hover:bg-paper after:absolute after:left-3 after:right-3 after:bottom-1 after:h-[2px] after:origin-left after:scale-x-0 after:bg-marigold after:transition-transform after:duration-300",
									isLinkActive(l.href)
										? "font-semibold text-marigold after:scale-x-100"
										: "hover:after:scale-x-100",
								)}
							>
								{l.label}
							</Link>
						))}
						{!user ? (
							<div className="mt-2 flex gap-2">
								<Link
									href={loginHref}
									onClick={() => setMobileOpen(false)}
									className="flex-1 rounded-xl px-4 py-2.5 text-center font-semibold ring-1 ring-line"
								>
									Log in
								</Link>
								<Link
									href="/register"
									onClick={() => setMobileOpen(false)}
									className="flex-1 rounded-xl bg-marigold px-4 py-2.5 text-center font-semibold text-ink"
								>
									Register
								</Link>
							</div>
						) : (
							<div className="mt-2 grid gap-1 border-t border-line pt-3">
								<MobileLink
									href={dashboardPath}
									label="Dashboard"
									onClick={() => setMobileOpen(false)}
								/>
								{role === "seller" ? (
									<MobileLink
										href="/dashboard/seller/listings"
										label="My listings"
										onClick={() => setMobileOpen(false)}
									/>
								) : null}
								<MobileLink
									href={ordersPath}
									label={ordersLabel}
									onClick={() => setMobileOpen(false)}
								/>
								<MobileLink
									href={profilePath}
									label="Profile"
									onClick={() => setMobileOpen(false)}
								/>
								<button
									type="button"
									onClick={onLogout}
									className="rounded-xl px-3 py-2.5 text-left font-medium text-rosewood hover:bg-paper"
								>
									Log out
								</button>
							</div>
						)}
					</nav>
					<div className="mt-4">
						<PriceTag>Buy &amp; sell pre-owned goods</PriceTag>
					</div>
				</div>
			) : null}
		</header>
	);
}

function MenuLink({
	href,
	label,
	onClick,
}: {
	href: string;
	label: string;
	onClick: () => void;
}) {
	return (
		<Link
			href={href}
			role="menuitem"
			onClick={onClick}
			className={cn("block px-4 py-2 text-[15px] hover:bg-paper")}
		>
			{label}
		</Link>
	);
}

function MobileLink({
	href,
	label,
	onClick,
}: {
	href: string;
	label: string;
	onClick: () => void;
}) {
	return (
		<Link
			href={href}
			onClick={onClick}
			className="rounded-xl px-3 py-2.5 font-medium hover:bg-paper"
		>
			{label}
		</Link>
	);
}
