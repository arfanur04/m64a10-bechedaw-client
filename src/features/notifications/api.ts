import { api } from "@/lib/api-client";
import type { NotificationItem } from "@/features/shared/types";

export function fetchNotifications(unreadOnly = false) {
  return api.get<NotificationItem[]>("/notifications", { unread: unreadOnly ? "true" : undefined });
}

export function fetchUnreadCount() {
  return api.get<{ count: number }>("/notifications/unread-count");
}

export function markNotificationRead(id: string) {
  return api.patch<NotificationItem>(`/notifications/${id}/read`, {});
}

export function markAllNotificationsRead() {
  return api.post<{ updated: number }>("/notifications/read-all", {});
}

/** Server notification links use API-era paths (/orders/:id) — map them to dashboard routes. */
export function resolveNotificationLink(link: string | undefined, role: string | undefined): string {
  if (!link) return role === "admin" ? "/dashboard/admin" : role === "seller" ? "/dashboard/seller" : "/dashboard/user";
  const orderMatch = link.match(/^\/orders\/([^/]+)$/);
  if (orderMatch) {
    if (role === "admin") return "/dashboard/admin/orders";
    if (role === "seller") return "/dashboard/seller/sales";
    return `/dashboard/user/orders/${orderMatch[1]}`;
  }
  if (link === "/orders") return role === "seller" ? "/dashboard/seller/sales" : "/dashboard/user/orders";
  if (link.startsWith("/sellers/")) return "/listings";
  if (link.startsWith("/profile"))
    return role === "admin" ? "/dashboard/admin/profile" : role === "seller" ? "/dashboard/seller/profile" : "/dashboard/user/profile";
  return link;
}
