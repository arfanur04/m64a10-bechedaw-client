"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { toast } from "@heroui/react";
import { signOut } from "@/lib/auth-client";
import { clearTokenCache } from "@/lib/api-client";
import { Logo } from "@/components/layout/logo";
import { NotificationsBell } from "@/components/layout/notifications-bell";
import { useMe } from "@/features/users/hooks";
import { cn } from "@/lib/cn";

export interface DashboardNavItem {
  href: string;
  label: string;
  icon: React.ReactNode;
}

interface DashboardShellProps {
  navItems: DashboardNavItem[];
  accountLabel: string;
  userName: string;
  userEmail?: string;
  avatarUrl?: string;
  role?: string;
  children: React.ReactNode;
}

export function DashboardShell({ navItems, accountLabel, userName, userEmail, avatarUrl, role, children }: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  // Live profile (invalidated on save) so the header avatar updates without a reload.
  const { data: me } = useMe();
  const headerAvatar = me?.profileImage ?? me?.image ?? avatarUrl;

  // Close the account menu on outside click/touch (pointerdown covers both).
  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [menuOpen]);

  const roleLabel = role === "admin" ? "Admin" : role === "seller" ? "Seller" : role === "user" ? "Buyer" : undefined;
  const dashboardPath = role === "admin" ? "/dashboard/admin" : role === "seller" ? "/dashboard/seller" : "/dashboard/user";
  const ordersPath =
    role === "admin" ? "/dashboard/admin/orders" : role === "seller" ? "/dashboard/seller/purchases" : "/dashboard/user/orders";
  const ordersLabel = role === "admin" ? "Orders" : role === "seller" ? "My purchases" : "My orders";
  const profilePath =
    role === "admin" ? "/dashboard/admin/profile" : role === "seller" ? "/dashboard/seller/profile" : "/dashboard/user/profile";
  const menuItems = [
    { href: dashboardPath, label: "Dashboard" },
    ...(role === "seller" ? [{ href: "/dashboard/seller/listings", label: "My listings" }] : []),
    { href: ordersPath, label: ordersLabel },
    { href: profilePath, label: "Profile" },
  ];

  const onLogout = async () => {
    await signOut();
    clearTokenCache();
    toast.success("Logged out");
    router.push("/");
    router.refresh();
  };

  // Only the longest matching nav item is active, so nested routes
  // (e.g. /dashboard/seller/sales/<id>) highlight a single link.
  const path = pathname ?? "";
  const activeHref = [...navItems]
    .sort((a, b) => b.href.length - a.href.length)
    .find((item) => path === item.href || path.startsWith(`${item.href}/`))?.href;
  const isActive = (href: string) => href === activeHref;

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[260px_1fr]">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-marigold focus:px-4 focus:py-2 focus:font-semibold focus:text-ink">
        Skip to content
      </a>
      <aside className="hidden bg-ink text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col">
        <div className="p-5">
          <Logo dark />
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3" aria-label="Dashboard">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(item.href) ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-medium transition",
                isActive(item.href) ? "bg-marigold font-semibold text-ink" : "text-white/80 hover:bg-white/10 hover:text-white",
              )}
            >
              {item.icon}
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="p-3">
          {userEmail ? (
            <p className="truncate px-3 pt-2 pb-1 text-sm text-white/60" title={userEmail}>
              {userEmail}
            </p>
          ) : null}
          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-medium text-white/80 transition hover:bg-white/10 hover:text-white"
          >
            <LogOut className="h-5 w-5" aria-hidden /> Log out
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-white px-4 py-3 sm:px-6">
          <div className="lg:hidden">
            <Logo />
          </div>
          <div className="ml-auto flex items-center gap-3">
            <NotificationsBell role={role} />
            <div className="relative flex items-center gap-2.5" ref={menuRef}>
              <button
                type="button"
                aria-label="Account menu"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((v) => !v)}
                className="flex h-9 w-9 cursor-pointer items-center justify-center overflow-hidden rounded-full bg-ink font-heading text-sm font-bold text-marigold"
              >
                {headerAvatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={headerAvatar} alt={userName} className="h-full w-full object-cover" />
                ) : (
                  userName.slice(0, 1).toUpperCase()
                )}
              </button>
              <span className="hidden leading-tight sm:block">
                <span className="block max-w-[160px] truncate text-sm font-semibold">{userName}</span>
                <span className="block text-xs text-ink-soft">{accountLabel}</span>
              </span>
              {menuOpen ? (
                <div role="menu" className="absolute top-full right-0 z-50 mt-2 w-56 max-w-[calc(100vw-1rem)] overflow-hidden rounded-2xl bg-white py-2 shadow-xl ring-1 ring-line">
                  <p className="truncate px-4 pt-2 pb-1 text-sm font-semibold">{roleLabel ? `${userName} (${roleLabel})` : userName}</p>
                  <p className="truncate px-4 pb-2 text-xs text-ink-soft">{userEmail ?? accountLabel}</p>
                  {menuItems.map((item) => (
                    <Link key={`${item.href}-${item.label}`} href={item.href} role="menuitem" onClick={() => setMenuOpen(false)} className="block px-4 py-2 text-[15px] hover:bg-paper">
                      {item.label}
                    </Link>
                  ))}
                  <button type="button" role="menuitem" onClick={onLogout} className="block w-full px-4 py-2 text-left text-[15px] text-rosewood hover:bg-paper">
                    Log out
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </header>

        <nav className="flex gap-1 overflow-x-auto border-b border-line bg-white px-3 py-2 lg:hidden" aria-label="Dashboard mobile">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(item.href) ? "page" : undefined}
              className={cn(
                "shrink-0 rounded-full px-3.5 py-2 text-sm font-medium whitespace-nowrap ring-1 ring-line",
                isActive(item.href) ? "bg-marigold font-semibold text-ink ring-marigold" : "bg-white text-ink-soft",
              )}
            >
              {item.label}
            </Link>
          ))}
          <button type="button" onClick={onLogout} className="shrink-0 rounded-full px-3.5 py-2 text-sm font-medium whitespace-nowrap text-rosewood ring-1 ring-line">
            Log out
          </button>
        </nav>

        <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 outline-none sm:px-6">{children}</main>
      </div>
    </div>
  );
}
