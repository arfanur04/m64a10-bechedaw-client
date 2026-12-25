"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchNotifications, fetchUnreadCount } from "@/features/notifications/api";
import { useSession } from "@/lib/auth-client";

export function useNotifications() {
  const { data: session } = useSession();
  return useQuery({
    // Keyed by user: the QueryClient survives logout/login in the same tab,
    // so an unscoped key would serve the previous account's notifications.
    queryKey: ["notifications", session?.user?.id ?? "guest"],
    queryFn: () => fetchNotifications(false),
    enabled: Boolean(session?.user),
    refetchInterval: 30_000,
  });
}

export function useUnreadCount() {
  const { data: session } = useSession();
  return useQuery({
    queryKey: ["notifications", "unread-count", session?.user?.id ?? "guest"],
    queryFn: fetchUnreadCount,
    enabled: Boolean(session?.user),
    refetchInterval: 30_000,
  });
}
