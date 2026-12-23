"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchMe, fetchMySellerApplications } from "@/features/users/api";
import { useSession } from "@/lib/auth-client";

export function useMe() {
  const { data: session } = useSession();
  return useQuery({
    queryKey: ["users", "me"],
    queryFn: fetchMe,
    enabled: Boolean(session?.user),
  });
}

export function useMySellerApplications() {
  const { data: session } = useSession();
  return useQuery({
    queryKey: ["seller-applications", "me"],
    queryFn: fetchMySellerApplications,
    enabled: Boolean(session?.user),
  });
}
