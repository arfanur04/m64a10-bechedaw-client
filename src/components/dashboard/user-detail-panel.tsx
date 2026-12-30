import type { AdminUserDetail } from "@/features/shared/types";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatBDT, formatDate, shortOrderId } from "@/lib/format";

/**
 * Full user profile + purchase/sales history, as shown in the Admin → Users
 * expanded row and the user detail modal (Admin → Reviews name clicks).
 */
export function UserDetailPanel({ detail, bannedOverride }: { detail: AdminUserDetail; bannedOverride?: boolean }) {
  const banned = bannedOverride ?? detail.user.isBanned;
  return (
    <>
      <div className="min-w-0">
        <p className="font-heading font-semibold">Profile</p>
        <dl className="mt-2 space-y-1.5 text-ink-soft">
          <div><dt className="inline font-semibold text-ink">Name: </dt><dd className="inline break-all">{detail.user.name}</dd></div>
          <div><dt className="inline font-semibold text-ink">Email: </dt><dd className="inline break-all">{detail.user.email}</dd></div>
          <div><dt className="inline font-semibold text-ink">Phone: </dt><dd className="inline">{detail.user.phone ?? "—"}</dd></div>
          <div><dt className="inline font-semibold text-ink">Address: </dt><dd className="inline break-words">{detail.user.address ?? "—"}</dd></div>
          <div><dt className="inline font-semibold text-ink">Business: </dt><dd className="inline break-words">{detail.user.businessName ?? "—"}{detail.user.businessDescription ? " · " + detail.user.businessDescription : ""}</dd></div>
          <div><dt className="inline font-semibold text-ink">Role: </dt><dd className="inline capitalize">{detail.user.role} · Seller: {detail.user.sellerStatus}</dd></div>
          <div><dt className="inline font-semibold text-ink">Access: </dt><dd className="inline">{banned ? "Banned" : "Active"}</dd></div>
          <div><dt className="inline font-semibold text-ink">Joined: </dt><dd className="inline">{formatDate(detail.user.createdAt)}</dd></div>
          <div><dt className="inline font-semibold text-ink">Wishlist: </dt><dd className="inline">{detail.user.wishlist?.length ?? 0} items</dd></div>
        </dl>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="min-w-0">
          <p className="font-heading font-semibold">Purchases ({detail.purchases.length})</p>
          {detail.purchases.length ? (
            <ul className="mt-2 space-y-2">
              {detail.purchases.map((o) => (
                <li key={o._id} className="break-words">
                  <span className="font-medium">{shortOrderId(o._id)}</span> {o.listingSnapshot.title} · {formatBDT(o.amount)} <StatusBadge value={o.paymentStatus} /> <StatusBadge value={o.status} /> <span className="text-ink-soft">{formatDate(o.createdAt)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-ink-soft">No purchases</p>
          )}
        </div>
        <div className="min-w-0">
          <p className="font-heading font-semibold">Sales ({detail.sales.length})</p>
          {detail.sales.length ? (
            <ul className="mt-2 space-y-2">
              {detail.sales.map((o) => (
                <li key={o._id} className="break-words">
                  <span className="font-medium">{shortOrderId(o._id)}</span> {o.listingSnapshot.title} · {formatBDT(o.amount)} <StatusBadge value={o.paymentStatus} /> <StatusBadge value={o.status} /> <span className="text-ink-soft">{formatDate(o.createdAt)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-ink-soft">No sales</p>
          )}
        </div>
      </div>
    </>
  );
}
