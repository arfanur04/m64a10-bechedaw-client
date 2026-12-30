"use client";

import Link from "next/link";
import type { Order } from "@/features/shared/types";
import { formatBDT, shortOrderId } from "@/lib/format";
import { StatusBadge } from "@/components/ui/status-badge";
import { cn } from "@/lib/cn";

interface OrdersTableProps {
  orders: Order[];
  viewer: "buyer" | "seller";
  renderActions: (order: Order) => React.ReactNode;
  detailBase: string;
}

/** Tables scroll sideways on small screens (overflow-x-auto wrapper). */
export function OrdersTable({ orders, viewer, renderActions, detailBase }: OrdersTableProps) {
  return (
    <div className="relative overflow-x-auto rounded-2xl bg-white ring-1 ring-line">
      <table className="w-full min-w-[720px] text-left text-[15px]">
        <thead>
          <tr className="border-b border-line text-sm text-ink-soft">
            <th scope="col" className="px-4 py-3 font-semibold">Order</th>
            <th scope="col" className="px-4 py-3 font-semibold">{viewer === "seller" ? "Buyer" : "Item"}</th>
            <th scope="col" className="px-4 py-3 font-semibold">Amount</th>
            <th scope="col" className="px-4 py-3 font-semibold">Payment</th>
            <th scope="col" className="px-4 py-3 font-semibold">Status</th>
            <th scope="col" className="px-4 py-3 font-semibold">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {orders.map((o) => (
            <tr key={o._id} className="align-middle">
              <td className="px-4 py-3 whitespace-nowrap">
                <Link href={`${detailBase}/${o._id}`} className="font-medium text-pine hover:underline">{shortOrderId(o._id)}</Link>
              </td>
              <td className="max-w-[220px] px-4 py-3">
                <span className="block truncate">{viewer === "seller" ? (typeof o.buyerId === "string" ? o.buyerId.slice(-6) : o.buyerId.name) : o.listingSnapshot.title}</span>
                {viewer === "seller" && typeof o.buyerId !== "string" && o.buyerId.email ? (
                  <span className="block truncate text-sm text-ink-soft" title={o.buyerId.email}>{o.buyerId.email}</span>
                ) : null}
              </td>
              <td className="px-4 py-3 whitespace-nowrap">{formatBDT(o.amount)}</td>
              <td className="px-4 py-3"><StatusBadge value={o.paymentStatus} /></td>
              <td className="px-4 py-3"><StatusBadge value={o.status} /></td>
              <td className={cn("px-4 py-3")}>{renderActions(o)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
