import { headers } from "next/headers";
import { getAuth, type SessionUser } from "@/lib/auth";

/**
 * Server-side session lookup for dashboard layouts. The layouts run this on
 * every request, so refreshing a private page never bounces a logged-in
 * user to login; with no session they render <LoginRedirect>, which carries
 * the requested page to /login as the post-login return address.
 */
export async function getServerSessionUser(): Promise<SessionUser | null> {
  // headers() first, outside the DB try/catch: its dynamic-render bailout
  // during prerendering must propagate, not be logged as a DB failure.
  const hdrs = await headers();
  try {
    const auth = await getAuth();
    const session = await auth.api.getSession({ headers: hdrs });
    return session?.user ?? null;
  } catch (error) {
    // Database unreachable after retry: treat as "no session" here (layouts
    // send the user to /login, which reports the clear 503) instead of
    // crashing the page render.
    console.error("[auth] MongoDB unavailable in getServerSessionUser", error);
    return null;
  }
}
