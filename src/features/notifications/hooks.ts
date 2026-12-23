"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchNotifications, fetchUnreadCount } from "@/features/notifications/api";
import { useSession } from "@/lib/auth-client";

export function useNotifications() {
  const { data: session } = useSession();
  return useQuery({
    queryKey: ["notifications"],
    queryFn: () => fetchNotifications(false),
    enabled: Boolean(session?.user),
    refetchInterval: 30_000,
  });
}

export function useUnreadCount() {
  const { data: session } = useSession();
  return useQuery({
    queryKey: ["notifications", "unread-count"],
    queryFn: fetchUnreadCount,
    enabled: Boolean(session?.user),
    refetchInterval: 30_000,
  });
}
