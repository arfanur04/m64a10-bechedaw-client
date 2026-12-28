import { api } from "@/lib/api-client";
import type { Listing } from "@/features/shared/types";

export interface ListingParams {
  search?: string;
  categoryId?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  condition?: string;
  location?: string;
  sort?: string;
  page?: number;
  limit?: number;
  featured?: string;
}

export function fetchListings(params: ListingParams = {}) {
  const q: Record<string, string | number | undefined> = {
    search: params.search || undefined,
    categoryId: params.categoryId || undefined,
    category: params.category || undefined,
    minPrice: params.minPrice,
    maxPrice: params.maxPrice,
    condition: params.condition || undefined,
    location: params.location || undefined,
    sort: params.sort || undefined,
    page: params.page,
    limit: params.limit,
    featured: params.featured,
  };
  return api.getPage<Listing>("/listings", q);
}

export function fetchFeaturedListings(limit = 8) {
  return api.getPage<Listing>("/listings/featured", { limit, page: 1 });
}

export function fetchListing(id: string) {
  return api.get<Listing>(`/listings/${id}`, undefined, false);
}

export function fetchMyListings(params: { page?: number; limit?: number; status?: string; search?: string } = {}) {
  return api.getPage<Listing>("/listings/mine", params);
}

export function createListing(formData: FormData) {
  return api.postForm<Listing>("/listings", formData);
}

export function updateListing(id: string, formData: FormData) {
  return api.patchForm<Listing>(`/listings/${id}`, formData);
}

export function deleteListing(id: string) {
  return api.del(`/listings/${id}`);
}
