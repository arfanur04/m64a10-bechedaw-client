import { ListingForm } from "@/components/dashboard/listing-form";
import { PageTitle } from "@/components/ui/states";

export default function CreateListingPage() {
  return (
    <div className="max-w-3xl">
      <PageTitle title="Create listing" subtitle="Seller account" />
      <ListingForm />
    </div>
  );
}
