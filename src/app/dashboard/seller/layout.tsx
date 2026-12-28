import Link from "next/link";
import { redirect } from "next/navigation";
import { Clock } from "lucide-react";
import { getServerSessionUser } from "@/lib/session";
import { LoginRedirect } from "@/components/auth/login-redirect";
import { SellerDashboardShell } from "@/components/dashboard/shells";
import { PriceTag } from "@/components/ui/price-tag";
import { PendingApplicationCancel } from "@/components/dashboard/cancel-application";

// Room for a cold-start MongoDB server selection (see lib/auth ensureConnected).
export const maxDuration = 60;

export default async function SellerDashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getServerSessionUser();
  if (!user) return <LoginRedirect />;

  const role = (user as { role?: string }).role;
  const sellerStatus = (user as { sellerStatus?: string }).sellerStatus ?? "none";

  if (role === "admin") redirect("/unauthorized");
  // Form applicants stay buyers until approved — send them to their status page.
  if (role !== "seller") redirect("/dashboard/user/become-seller");

  // Sell-at-registration accounts (role=seller, not yet approved) see the
  // pending status page here and get no seller features.
  if (sellerStatus !== "approved") {
    return (
      <SellerDashboardShell userName={user.name} userEmail={user.email} avatarUrl={user.image ?? undefined} sellerStatus={sellerStatus}>
        <div className="flex flex-col items-start gap-4 rounded-2xl bg-white p-8 ring-1 ring-line">
          <PriceTag>Pending</PriceTag>
          <h1 className="flex items-center gap-2 text-2xl font-bold">
            <Clock className="h-6 w-6 text-marigold-dark" aria-hidden />
            {sellerStatus === "rejected" ? "Your seller application was rejected." : "Your seller application is in review."}
          </h1>
          <p className="max-w-lg text-ink-soft">
            {sellerStatus === "rejected"
              ? "An admin reviewed your application and did not approve it this time. You can keep buying while you prepare a new application."
              : "You can keep buying while an admin checks your application. Your seller tools will unlock once you are approved."}
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/" className="inline-flex h-10 items-center rounded-xl bg-marigold px-4 font-semibold text-ink hover:bg-marigold-dark">
              Go to homepage
            </Link>
            <Link href="/listings" className="inline-flex h-10 items-center rounded-xl px-4 font-semibold ring-1 ring-line hover:bg-paper">
              Keep browsing
            </Link>
          </div>
          <PendingApplicationCancel />
        </div>
      </SellerDashboardShell>
    );
  }

  return (
    <SellerDashboardShell userName={user.name} userEmail={user.email} avatarUrl={user.image ?? undefined} sellerStatus={sellerStatus}>
      {children}
    </SellerDashboardShell>
  );
}
