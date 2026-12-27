"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchOrder, fetchOrders, fetchReceipt } from "@/features/orders/api";
import { useSession } from "@/lib/auth-client";

// Keyed by user (like useMe/notifications): switching accounts in the same
// tab must not serve the previous account's orders from the 30s cache.
export function useOrders(scope: "buyer" | "seller", page = 1, limit = 12, status?: string) {
  const { data: session } = useSession();
  const userId = session?.user?.id ?? "guest";
  return useQuery({
    queryKey: ["orders", userId, scope, page, limit, status ?? ""],
    queryFn: () => fetchOrders(scope, { page, limit, status }),
    placeholderData: (prev) => prev,
  });
}

export function useOrder(id: string) {
  const { data: session } = useSession();
  const userId = session?.user?.id ?? "guest";
  return useQuery({
    queryKey: ["orders", userId, id],
    queryFn: () => fetchOrder(id),
    enabled: Boolean(id),
  });
}

export function useReceipt(id: string) {
  const { data: session } = useSession();
  const userId = session?.user?.id ?? "guest";
  return useQuery({
    queryKey: ["orders", userId, id, "receipt"],
    queryFn: () => fetchReceipt(id),
    enabled: Boolean(id),
  });
}
