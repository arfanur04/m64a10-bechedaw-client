import { fetchMe } from "@/features/users/api";
import { requiredRoleForPath, safeInternalPath } from "@/features/auth/return-path";
import { authClient } from "@/lib/auth-client";
import type { Role } from "@/features/shared/types";

async function fetchCurrentRole(): Promise<Role | undefined> {
  try {
    // The API profile is authoritative for role.
    return (await fetchMe()).role;
  } catch {
    // Fall through to the session's role claim.
  }
  try {
    const { data } = await authClient.getSession();
    return (data?.user as { role?: Role } | undefined)?.role;
  } catch {
    return undefined;
  }
}

/**
 * Where to send a freshly logged-in user: the validated return address when
 * there is one (and their role may open it), otherwise the home page.
 * Used right after email login and by /post-login after Google OAuth.
 */
export async function resolvePostLoginPath(raw: string | null | undefined): Promise<string> {
  const target = safeInternalPath(raw);
  if (!target) return "/";
  const requiredRole = requiredRoleForPath(target);
  if (!requiredRole) return target;
  const role = await fetchCurrentRole();
  return role === requiredRole ? target : "/";
}
