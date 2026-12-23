import { requireDashboardRole } from "@/lib/session";
import { AdminDashboardShell } from "@/components/dashboard/shells";

export default async function AdminDashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireDashboardRole("admin");
  return (
    <AdminDashboardShell userName={user.name} userEmail={user.email} avatarUrl={user.image ?? undefined}>
      {children}
    </AdminDashboardShell>
  );
}
