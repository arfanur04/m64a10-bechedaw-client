import { headers } from "next/headers";
import { auth, ensureConnected, type SessionUser } from "@/lib/auth";

/**
 * Server-side session lookup for dashboard layouts. The layouts run this on
 * every request, so refreshing a private page never bounces a logged-in
 * user to login; with no session they render <LoginRedirect>, which carries
 * the requested page to /login as the post-login return address.
 */
export async function getServerSessionUser(): Promise<SessionUser | null> {
  try {
    await ensureConnected();
  } catch (error) {
    // Database unreachable after retry: treat as "no session" here (layouts
    // send the user to /login, which reports the clear 503) instead of
    // crashing the page render.
    console.error("[auth] MongoDB unavailable in getServerSessionUser", error);
    return null;
  }
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user ?? null;
}
