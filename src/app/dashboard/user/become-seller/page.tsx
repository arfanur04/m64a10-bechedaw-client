"use client";

import Link from "next/link";
import { Clock, X } from "lucide-react";
import { useMe, useMySellerApplications } from "@/features/users/hooks";
import { SellerApplicationForm } from "@/components/dashboard/seller-application-form";
import { PageTitle } from "@/components/ui/states";
import { AppButton } from "@/components/ui/button";
import { PriceTag } from "@/components/ui/price-tag";

export default function BecomeSellerDashboardPage() {
  const { data: me } = useMe();
  const { data: applications } = useMySellerApplications();

  if (me?.role === "seller" && me.sellerStatus === "approved") {
    return (
      <div className="max-w-2xl">
        <PageTitle title="Become a seller" subtitle="Buyer account" />
        <div className="rounded-2xl bg-white p-6 ring-1 ring-line">
          <p className="font-heading text-lg font-semibold">You are an approved seller 🎉</p>
          <p className="mt-1 text-ink-soft">Your seller tools are ready in the seller dashboard.</p>
          <Link href="/dashboard/seller" className="mt-4 inline-block">
            <AppButton>Open seller dashboard</AppButton>
          </Link>
        </div>
      </div>
    );
  }

  const pendingApplication = applications?.find((a) => a.status === "pending");

  return (
    <div className="max-w-2xl">
      <PageTitle title="Become a seller" subtitle="Buyer account" />
      {me?.sellerStatus === "pending" ? (
        <div className="mb-6 flex flex-col items-start gap-3 rounded-2xl bg-white p-6 ring-1 ring-line">
          <PriceTag>Pending review</PriceTag>
          <h2 className="flex items-center gap-2 text-xl font-bold">
            <Clock className="h-5 w-5 text-marigold-dark" aria-hidden />
            Your seller application is in review
          </h2>
          <p className="max-w-lg text-ink-soft">
            {pendingApplication ? <>Application for <span className="font-semibold text-ink">{pendingApplication.businessName}</span> is waiting for an admin.</> : "An admin is checking your application."}{" "}
            You can keep buying meanwhile — your seller tools unlock once you are approved.
          </p>
        </div>
      ) : me?.sellerStatus === "rejected" ? (
        <div className="mb-6 flex flex-col items-start gap-3 rounded-2xl bg-white p-6 ring-1 ring-line">
          <PriceTag>Rejected</PriceTag>
          <h2 className="flex items-center gap-2 text-xl font-bold">
            <X className="h-5 w-5 text-rosewood" aria-hidden />
            Your last application was rejected
          </h2>
          <p className="max-w-lg text-ink-soft">An admin reviewed your application and did not approve it this time. You can apply again below.</p>
        </div>
      ) : null}
      <SellerApplicationForm />
    </div>
  );
}
