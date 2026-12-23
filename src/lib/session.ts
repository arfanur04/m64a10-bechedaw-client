import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth, type SessionUser } from "@/lib/auth";
import type { Role } from "@/features/shared/types";

export async function getServerSessionUser(): Promise<SessionUser | null> {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user ?? null;
}

/**
 * Server-side dashboard guard: no session → login, wrong role → /unauthorized.
 * Runs in the dashboard layout so refreshing a private page never bounces a
 * logged-in user to login.
 */
export async function requireDashboardRole(role: Role): Promise<SessionUser> {
  const user = await getServerSessionUser();
  if (!user) redirect("/login");
  const actual = (user as SessionUser & { role?: string }).role;
  if (actual !== role) redirect("/unauthorized");
  return user;
}
