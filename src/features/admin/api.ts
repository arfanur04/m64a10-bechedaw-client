import { api } from "@/lib/api-client";
import type {
  AdminOrderDetail,
  AdminUserDetail,
  Listing,
  Order,
  PaymentRecord,
  Review,
  Role,
  SellerApplication,
  UserProfile,
} from "@/features/shared/types";

type Query = Record<string, string | number | undefined>;

export function fetchAdminUsers(params: Query = {}) {
  return api.getPage<UserProfile>("/admin/users", params);
}
export function banUser(id: string, isBanned: boolean) {
  return api.patch<UserProfile>(`/admin/users/${id}/ban`, { isBanned });
}
export function setUserRole(id: string, role: Role) {
  return api.patch<UserProfile>(`/admin/users/${id}/role`, { role });
}
export function fetchSellerApplications(params: Query = {}) {
  return api.get<SellerApplication[]>("/admin/seller-applications", params);
}
export function reviewSellerApplication(id: string, decision: "approved" | "rejected" | "pending") {
  return api.patch<SellerApplication>(`/admin/seller-applications/${id}/review`, { decision });
}
export function deleteSellerApplication(id: string) {
  return api.del<SellerApplication>(`/admin/seller-applications/${id}`);
}
export function fetchAdminListings(params: Query = {}) {
  return api.getPage<Listing>("/admin/listings", params);
}
export function setListingStatus(id: string, status: "pending" | "active" | "rejected") {
  return api.patch<Listing>(`/admin/listings/${id}/status`, { status });
}
export function setListingFeatured(id: string, isFeatured: boolean) {
  return api.patch<Listing>(`/admin/listings/${id}/featured`, { isFeatured });
}
export function adminDeleteListing(id: string) {
  return api.del(`/admin/listings/${id}`);
}
export function fetchAdminOrders(params: Query = {}) {
  return api.getPage<Order>("/admin/orders", params);
}
export function fetchAdminOrder(id: string) {
  return api.get<AdminOrderDetail>(`/admin/orders/${id}`);
}
export function fetchAdminUserDetail(id: string) {
  return api.get<AdminUserDetail>(`/admin/users/${id}`);
}
export function refundAdminOrder(id: string) {
  return api.post<Order>(`/admin/orders/${id}/refund`, {});
}
export function fetchTransactions(params: Query = {}) {
  return api.getPage<PaymentRecord>("/admin/transactions", params);
}
export function fetchAdminReviews(params: Query = {}) {
  return api.getPage<Review>("/admin/reviews", params);
}
