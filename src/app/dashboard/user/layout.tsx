import { requireDashboardRole } from "@/lib/session";
import { UserDashboardShell } from "@/components/dashboard/shells";

export default async function UserDashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireDashboardRole("user");
  return (
    <UserDashboardShell userName={user.name} userEmail={user.email} avatarUrl={user.image ?? undefined}>
      {children}
    </UserDashboardShell>
  );
}
