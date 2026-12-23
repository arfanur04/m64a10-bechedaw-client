"use client";

import { useQuery } from "@tanstack/react-query";
import {
  fetchFeaturedListings,
  fetchListing,
  fetchListings,
  fetchMyListings,
  type ListingParams,
} from "@/features/listings/api";

export const listingKeys = {
  all: ["listings"] as const,
  featured: (limit: number) => ["listings", "featured", limit] as const,
  detail: (id: string) => ["listings", id] as const,
  mine: (page: number, limit: number) => ["listings", "mine", page, limit] as const,
};

export function useListings(params: ListingParams) {
  return useQuery({
    queryKey: ["listings", params],
    queryFn: () => fetchListings(params),
    placeholderData: (prev) => prev,
  });
}

export function useFeaturedListings(limit = 8) {
  return useQuery({
    queryKey: listingKeys.featured(limit),
    queryFn: () => fetchFeaturedListings(limit),
  });
}

export function useListing(id: string) {
  return useQuery({
    queryKey: listingKeys.detail(id),
    queryFn: () => fetchListing(id),
    enabled: Boolean(id),
  });
}

export function useMyListings(page = 1, limit = 12) {
  return useQuery({
    queryKey: listingKeys.mine(page, limit),
    queryFn: () => fetchMyListings({ page, limit }),
  });
}
