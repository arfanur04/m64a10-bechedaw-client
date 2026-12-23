import { SkeletonTable } from "@/components/ui/states";

export default function DashboardLoading() {
  return (
    <div aria-label="Loading">
      <div className="mb-6 h-10 w-56 animate-pulse rounded bg-ink/10" />
      <SkeletonTable rows={6} />
    </div>
  );
}
