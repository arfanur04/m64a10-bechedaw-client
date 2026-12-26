import type { Role } from "@/features/shared/types";

const DUMMY_ORIGIN = "http://internal.invalid";
// Pages that must never be a post-login destination (auth loop / dead end).
const NON_RETURNABLE = ["/login", "/register", "/unauthorized", "/post-login"];

/**
 * Validate a user-supplied return address. Returns the normalized internal
 * path (pathname + query + hash) or null for anything that is not a plain
 * same-site path — absolute URLs, protocol-relative `//host`, backslash or
 * whitespace tricks, API routes, and the auth pages themselves.
 */
export function safeInternalPath(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const value = raw.trim();
  if (!value || value.length > 2048) return null;
  if (/[\s\\]/.test(value) || /[\u0000-\u001f\u007f]/.test(value)) return null;
  if (!value.startsWith("/") || value.startsWith("//")) return null;

  let url: URL;
  try {
    url = new URL(value, DUMMY_ORIGIN);
  } catch {
    return null;
  }
  if (url.origin !== DUMMY_ORIGIN) return null;

  const path = url.pathname;
  if (path.startsWith("//")) return null;
  if (path === "/api" || path.startsWith("/api/")) return null;
  if (NON_RETURNABLE.some((p) => path === p || path.startsWith(`${p}/`))) return null;

  return `${path}${url.search}${url.hash}`;
}

/**
 * The only role allowed to open a dashboard section, mirroring the server
 * layouts under src/app/dashboard. Null when the path needs no particular
 * role (public pages, checkout, ...).
 */
export function requiredRoleForPath(path: string): Role | null {
  let pathname: string;
  try {
    pathname = new URL(path, DUMMY_ORIGIN).pathname;
  } catch {
    return null;
  }
  if (pathname === "/dashboard/admin" || pathname.startsWith("/dashboard/admin/")) return "admin";
  if (pathname === "/dashboard/seller" || pathname.startsWith("/dashboard/seller/")) return "seller";
  if (pathname === "/dashboard/user" || pathname.startsWith("/dashboard/user/")) return "user";
  return null;
}
