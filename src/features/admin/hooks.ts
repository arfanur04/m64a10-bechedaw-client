"use client";

import { useQuery } from "@tanstack/react-query";
import {
  fetchAdminListings,
  fetchAdminOrders,
  fetchAdminReviews,
  fetchAdminUsers,
  fetchSellerApplications,
  fetchTransactions,
} from "@/features/admin/api";

export function useAdminUsers(params: Record<string, string | number | undefined>) {
  return useQuery({ queryKey: ["admin", "users", params], queryFn: () => fetchAdminUsers(params), placeholderData: (p) => p });
}
export function useSellerApplications() {
  return useQuery({ queryKey: ["admin", "seller-applications"], queryFn: () => fetchSellerApplications({}) });
}
export function useAdminListings(params: Record<string, string | number | undefined>) {
  return useQuery({ queryKey: ["admin", "listings", params], queryFn: () => fetchAdminListings(params), placeholderData: (p) => p });
}
export function useAdminOrders(params: Record<string, string | number | undefined>) {
  return useQuery({ queryKey: ["admin", "orders", params], queryFn: () => fetchAdminOrders(params), placeholderData: (p) => p });
}
export function useTransactions(params: Record<string, string | number | undefined>) {
  return useQuery({ queryKey: ["admin", "transactions", params], queryFn: () => fetchTransactions(params), placeholderData: (p) => p });
}
export function useAdminReviews(params: Record<string, string | number | undefined>) {
  return useQuery({ queryKey: ["admin", "reviews", params], queryFn: () => fetchAdminReviews(params), placeholderData: (p) => p });
}
