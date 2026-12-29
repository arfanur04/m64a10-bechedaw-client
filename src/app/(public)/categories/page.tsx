"use client";

import Link from "next/link";
import { ArrowRight, FolderOpen } from "lucide-react";
import { useCategories } from "@/features/categories/hooks";
import { EmptyState, ErrorState, PageTitle } from "@/components/ui/states";

export default function CategoriesPage() {
  const { data, isLoading, isError, refetch } = useCategories();
  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <PageTitle title="Categories" subtitle="Browse pre-owned goods by category." />
      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-white ring-1 ring-line" />
          ))}
        </div>
      ) : isError ? (
        <ErrorState message="Categories could not be loaded." onRetry={() => void refetch()} />
      ) : !data?.length ? (
        <EmptyState title="No categories yet" description="Categories will appear here once an admin adds them." />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((c) => (
            <Link key={c._id} href={`/categories/${c._id}`} className="group flex items-center gap-4 rounded-2xl bg-white p-5 ring-1 ring-line transition hover:ring-marigold">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-marigold/25 transition group-hover:bg-marigold">
                <FolderOpen className="h-6 w-6" aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="block font-heading text-lg font-semibold break-words">{c.name}</span>
                {c.description ? <span className="block truncate text-sm text-ink-soft">{c.description}</span> : null}
              </span>
              <ArrowRight className="ml-auto h-5 w-5 shrink-0 text-ink/30 group-hover:text-ink" aria-hidden />
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}
