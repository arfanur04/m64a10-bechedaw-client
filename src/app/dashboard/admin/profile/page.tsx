import { ProfileForm } from "@/components/dashboard/profile-form";
import { PageTitle } from "@/components/ui/states";

export default function AdminProfilePage() {
  return (
    <div className="max-w-2xl">
      <PageTitle title="Profile" subtitle="Admin account" />
      <ProfileForm />
    </div>
  );
}
