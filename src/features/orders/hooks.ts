"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchOrder, fetchOrders, fetchReceipt } from "@/features/orders/api";

export function useOrders(scope: "buyer" | "seller", page = 1, limit = 12, status?: string) {
  return useQuery({
    queryKey: ["orders", scope, page, limit, status ?? ""],
    queryFn: () => fetchOrders(scope, { page, limit, status }),
    placeholderData: (prev) => prev,
  });
}

export function useOrder(id: string) {
  return useQuery({
    queryKey: ["orders", id],
    queryFn: () => fetchOrder(id),
    enabled: Boolean(id),
  });
}

export function useReceipt(id: string) {
  return useQuery({
    queryKey: ["orders", id, "receipt"],
    queryFn: () => fetchReceipt(id),
    enabled: Boolean(id),
  });
}
