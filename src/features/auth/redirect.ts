import { fetchMe } from "@/features/users/api";
import type { Role } from "@/features/shared/types";

export function dashboardPathForRole(role: Role | undefined): string {
  if (role === "admin") return "/dashboard/admin";
  if (role === "seller") return "/dashboard/seller";
  return "/dashboard/user";
}

/** After a fresh login the API profile is authoritative for role/sellerStatus. */
export async function postLoginPath(): Promise<string> {
  try {
    const me = await fetchMe();
    return dashboardPathForRole(me.role);
  } catch {
    return "/dashboard/user";
  }
}

