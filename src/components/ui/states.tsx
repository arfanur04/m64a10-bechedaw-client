"use client";

import { Inbox, TriangleAlert } from "lucide-react";
import { AppButton } from "@/components/ui/button";

export function SkeletonCard() {
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-line">
      <div className="aspect-[4/3] animate-pulse bg-ink/10" />
      <div className="space-y-3 p-4">
        <div className="h-4 w-3/4 animate-pulse rounded bg-ink/10" />
        <div className="h-3 w-1/2 animate-pulse rounded bg-ink/10" />
        <div className="h-9 w-full animate-pulse rounded-xl bg-ink/10" />
      </div>
    </div>
  );
}

export function SkeletonGrid({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} />
      ))}
    </div>
  );
}

export function SkeletonTable({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-2 rounded-2xl bg-white p-4 ring-1 ring-line">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-10 animate-pulse rounded-lg bg-ink/8" />
      ))}
    </div>
  );
}

interface EmptyStateProps {
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ title, description, actionLabel, onAction }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl bg-white px-6 py-14 text-center ring-1 ring-line">
      <Inbox className="h-10 w-10 text-ink/30" aria-hidden />
      <p className="font-heading text-lg font-semibold">{title}</p>
      {description ? <p className="max-w-md text-sm text-ink-soft">{description}</p> : null}
      {actionLabel && onAction ? (
        <AppButton className="mt-3" onPress={onAction}>
          {actionLabel}
        </AppButton>
      ) : null}
    </div>
  );
}

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
}

export function ErrorState({ title = "Something went wrong", message, onRetry }: ErrorStateProps) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl bg-white px-6 py-14 text-center ring-1 ring-line">
      <TriangleAlert className="h-10 w-10 text-rosewood" aria-hidden />
      <p className="font-heading text-lg font-semibold">{title}</p>
      {message ? <p className="max-w-md text-sm text-ink-soft">{message}</p> : null}
      {onRetry ? (
        <AppButton className="mt-3" onPress={onRetry}>
          Try again
        </AppButton>
      ) : null}
    </div>
  );
}

export function PageTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-6">
      <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
      {subtitle ? <p className="mt-1 text-ink-soft">{subtitle}</p> : null}
    </div>
  );
}
