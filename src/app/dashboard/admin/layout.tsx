import { redirect } from "next/navigation";
import { getServerSessionUser } from "@/lib/session";
import { LoginRedirect } from "@/components/auth/login-redirect";
import { AdminDashboardShell } from "@/components/dashboard/shells";

// Room for a cold-start MongoDB server selection (see lib/auth ensureConnected).
export const maxDuration = 60;

export default async function AdminDashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getServerSessionUser();
  if (!user) return <LoginRedirect />;
  if ((user as { role?: string }).role !== "admin") redirect("/unauthorized");
  return (
    <AdminDashboardShell userName={user.name} userEmail={user.email} avatarUrl={user.image ?? undefined}>
      {children}
    </AdminDashboardShell>
  );
}
