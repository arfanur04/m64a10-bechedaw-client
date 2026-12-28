import { api } from "@/lib/api-client";
import type { SellerApplication, UserProfile, WishlistItem } from "@/features/shared/types";

export interface UpdateProfileBody {
  name?: string;
  phone?: string;
  address?: string;
  profileImage?: string;
  businessName?: string;
  businessDescription?: string;
}

export function fetchMe() {
  return api.get<UserProfile>("/users/me");
}

export function updateProfile(body: UpdateProfileBody) {
  return api.patch<UserProfile>("/users/me", body);
}

export function uploadAvatar(file: File) {
  const formData = new FormData();
  formData.set("avatar", file);
  return api.postForm<UserProfile>("/users/me/avatar", formData);
}

export function onboardSeller(body: {
  businessName?: string;
  businessDescription?: string;
  phone?: string;
  address?: string;
}) {
  return api.post<UserProfile>("/users/onboarding", body);
}

export function fetchMyWishlist() {
  return api.get<WishlistItem[]>("/users/wishlist");
}

export function addToWishlist(listingId: string) {
  return api.post<UserProfile>("/users/wishlist", { listingId });
}

export function removeFromWishlist(listingId: string) {
  return api.del<UserProfile>(`/users/wishlist/${listingId}`);
}

export function createSellerApplication(formData: FormData) {
  return api.postForm<SellerApplication>("/seller-applications", formData);
}

export function fetchMySellerApplications() {
  return api.get<SellerApplication[]>("/seller-applications/me");
}

export function cancelSellerApplication(id: string) {
  return api.del<SellerApplication>(`/seller-applications/${id}`);
}

export function fetchApplicationNidUrl(id: string) {
  return api.get<{ url: string }>(`/seller-applications/${id}/nid-url`);
}
