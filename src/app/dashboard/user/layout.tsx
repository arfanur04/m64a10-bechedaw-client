import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getServerSessionUser } from "@/lib/session";
import { LoginRedirect } from "@/components/auth/login-redirect";
import { UserDashboardShell } from "@/components/dashboard/shells";

// Room for a cold-start MongoDB server selection (see lib/auth ensureConnected).
export const maxDuration = 60;

export default async function UserDashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getServerSessionUser();
  if (!user) return <LoginRedirect />;
  const role = (user as { role?: string }).role;
  const sellerStatus = (user as { sellerStatus?: string }).sellerStatus;
  // Pending sellers (role=seller, not yet approved) are blocked from the
  // seller dashboard, but may open exactly this one buyer page to manage
  // their saved items. x-pathname is stamped by src/proxy.ts (unforgeable
  // on this segment) — every other buyer route stays role=user only.
  const pathname = (await headers()).get("x-pathname");
  const isWishlistPage = pathname === "/dashboard/user/wishlist";
  const allowed =
    role === "user" || (isWishlistPage && role === "seller" && sellerStatus === "pending");
  if (!allowed) redirect("/unauthorized");
  return (
    <UserDashboardShell userName={user.name} userEmail={user.email} avatarUrl={user.image ?? undefined}>
      {children}
    </UserDashboardShell>
  );
}
