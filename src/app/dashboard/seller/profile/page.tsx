import { ProfileForm } from "@/components/dashboard/profile-form";
import { PageTitle } from "@/components/ui/states";

export default function SellerProfilePage() {
  return (
    <div className="max-w-2xl">
      <PageTitle title="Profile" subtitle="Seller account" />
      <ProfileForm seller />
    </div>
  );
}
