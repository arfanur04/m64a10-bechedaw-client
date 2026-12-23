"use client";

import { use } from "react";
import { SellerOrderDetail } from "@/components/dashboard/seller-order-detail";

export default function SellerPurchaseDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <SellerOrderDetail id={id} viewer="buyer" />;
}
