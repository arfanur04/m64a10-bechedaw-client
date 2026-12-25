"use client";

import { useQuery } from "@tanstack/react-query";
import {
  fetchAdminListings,
  fetchAdminOrder,
  fetchAdminOrders,
  fetchAdminReviews,
  fetchAdminUserDetail,
  fetchAdminUsers,
  fetchSellerApplications,
  fetchTransactions,
} from "@/features/admin/api";

export function useAdminUsers(params: Record<string, string | number | undefined>) {
  return useQuery({ queryKey: ["admin", "users", params], queryFn: () => fetchAdminUsers(params), placeholderData: (p) => p });
}
export function useSellerApplications(params: Record<string, string | number | undefined> = {}) {
  return useQuery({ queryKey: ["admin", "seller-applications", params], queryFn: () => fetchSellerApplications(params), placeholderData: (p) => p });
}
export function useAdminListings(params: Record<string, string | number | undefined>) {
  return useQuery({ queryKey: ["admin", "listings", params], queryFn: () => fetchAdminListings(params), placeholderData: (p) => p });
}
export function useAdminOrders(params: Record<string, string | number | undefined>) {
  return useQuery({ queryKey: ["admin", "orders", params], queryFn: () => fetchAdminOrders(params), placeholderData: (p) => p });
}
export function useAdminOrderDetail(id: string | null) {
  return useQuery({
    queryKey: ["admin", "orders", "detail", id],
    queryFn: () => fetchAdminOrder(id as string),
    enabled: Boolean(id),
  });
}
export function useAdminUserDetail(id: string | null) {
  return useQuery({
    queryKey: ["admin", "users", "detail", id],
    queryFn: () => fetchAdminUserDetail(id as string),
    enabled: Boolean(id),
  });
}
export function useTransactions(params: Record<string, string | number | undefined>) {
  return useQuery({ queryKey: ["admin", "transactions", params], queryFn: () => fetchTransactions(params), placeholderData: (p) => p });
}
export function useAdminReviews(params: Record<string, string | number | undefined>) {
  return useQuery({ queryKey: ["admin", "reviews", params], queryFn: () => fetchAdminReviews(params), placeholderData: (p) => p });
}
