"use client";

import { use } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchMyListings } from "@/features/listings/api";
import { ListingForm } from "@/components/dashboard/listing-form";
import { ErrorState, PageTitle } from "@/components/ui/states";

export default function EditListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["listings", "mine", "all"],
    queryFn: () => fetchMyListings({ page: 1, limit: 100 }),
  });
  const listing = data?.data.find((l) => l._id === id);

  return (
    <div className="max-w-3xl">
      <PageTitle title="Edit listing" subtitle="Seller account" />
      {isLoading ? (
        <div className="h-96 animate-pulse rounded-2xl bg-white ring-1 ring-line" />
      ) : isError || !listing ? (
        <ErrorState title="Listing not found" message="This listing could not be loaded. It may not be yours." onRetry={() => void refetch()} />
      ) : (
        <ListingForm listing={listing} />
      )}
    </div>
  );
}
