import { redirect } from "next/navigation";
import { getServerSessionUser } from "@/lib/session";
import { LoginRedirect } from "@/components/auth/login-redirect";
import { UserDashboardShell } from "@/components/dashboard/shells";

// Room for a cold-start MongoDB server selection (see lib/auth ensureConnected).
export const maxDuration = 60;

export default async function UserDashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getServerSessionUser();
  if (!user) return <LoginRedirect />;
  if ((user as { role?: string }).role !== "user") redirect("/unauthorized");
  return (
    <UserDashboardShell userName={user.name} userEmail={user.email} avatarUrl={user.image ?? undefined}>
      {children}
    </UserDashboardShell>
  );
}
