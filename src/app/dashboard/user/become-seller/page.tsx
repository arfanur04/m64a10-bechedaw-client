"use client";

import Link from "next/link";
import { useMe } from "@/features/users/hooks";
import { SellerApplicationForm } from "@/components/dashboard/seller-application-form";
import { PageTitle } from "@/components/ui/states";
import { AppButton } from "@/components/ui/button";

export default function BecomeSellerDashboardPage() {
  const { data: me } = useMe();
  return (
    <div className="max-w-2xl">
      <PageTitle title="Become a seller" subtitle="Buyer account" />
      {me?.role === "seller" && me.sellerStatus === "approved" ? (
        <div className="rounded-2xl bg-white p-6 ring-1 ring-line">
          <p className="font-heading text-lg font-semibold">You are an approved seller 🎉</p>
          <p className="mt-1 text-ink-soft">Your seller tools are ready in the seller dashboard.</p>
          <Link href="/dashboard/seller" className="mt-4 inline-block">
            <AppButton>Open seller dashboard</AppButton>
          </Link>
        </div>
      ) : (
        <SellerApplicationForm />
      )}
    </div>
  );
}
