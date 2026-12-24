"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { toast } from "@heroui/react";
import { signOut } from "@/lib/auth-client";
import { clearTokenCache } from "@/lib/api-client";
import { Logo } from "@/components/layout/logo";
import { NotificationsBell } from "@/components/layout/notifications-bell";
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
      <aside className="hidden bg-ink text-white lg:flex lg:flex-col">
        <div className="p-5">
          <Logo dark />
        </div>
        <nav className="flex-1 space-y-1 px-3" aria-label="Dashboard">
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
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-ink font-heading text-sm font-bold text-marigold">
                {avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={avatarUrl} alt={userName} className="h-full w-full object-cover" />
                ) : (
                  userName.slice(0, 1).toUpperCase()
                )}
              </span>
              <span className="hidden leading-tight sm:block">
                <span className="block max-w-[160px] truncate text-sm font-semibold">{userName}</span>
                <span className="block text-xs text-ink-soft">{accountLabel}</span>
              </span>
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
