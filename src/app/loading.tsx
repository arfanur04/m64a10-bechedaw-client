import { SkeletonGrid } from "@/components/ui/states";

export default function Loading() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6" aria-label="Loading">
      <div className="mb-8 h-10 w-64 animate-pulse rounded bg-ink/10" />
      <SkeletonGrid count={8} />
    </main>
  );
}
