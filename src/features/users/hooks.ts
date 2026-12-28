"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchMe, fetchMySellerApplications, fetchMyWishlist } from "@/features/users/api";
import { useSession } from "@/lib/auth-client";

export function useMe() {
  const { data: session } = useSession();
  return useQuery({
    // Keyed by user so switching accounts in the same tab can't serve the
    // previous account's profile from cache.
    queryKey: ["users", "me", session?.user?.id ?? "guest"],
    queryFn: fetchMe,
    enabled: Boolean(session?.user),
  });
}

export function useMyWishlist() {
  const { data: session } = useSession();
  return useQuery({
    // Under ["users","me"] so existing wishlist toggles (which invalidate
    // ["users","me"]) refresh this too; keyed by user for account switches.
    queryKey: ["users", "me", session?.user?.id ?? "guest", "wishlist"],
    queryFn: fetchMyWishlist,
    enabled: Boolean(session?.user),
  });
}

export function useMySellerApplications() {
  const { data: session } = useSession();
  return useQuery({
    queryKey: ["seller-applications", "me", session?.user?.id ?? "guest"],
    queryFn: fetchMySellerApplications,
    enabled: Boolean(session?.user),
  });
}
