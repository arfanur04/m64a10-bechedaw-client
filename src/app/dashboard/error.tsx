"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { AppButton } from "@/components/ui/button";

/**
 * Error boundary for the dashboard segment. Placed here (the parent of the
 * admin/user/seller layouts) so it also catches errors thrown by those
 * layouts themselves — e.g. getServerSessionUser rethrowing a database
 * outage — which same-segment boundaries would miss. The Try again button
 * uses retry() (not reset()): retry re-fetches and re-renders the segment,
 * re-running the layout's session lookup and connection attempt, instead
 * of bouncing the user to /login.
 */
export default function DashboardError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error("[dashboard] render failed", error);
  }, [error]);

  return (
    <main className="mx-auto w-full max-w-md px-4 py-16 text-center">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-paper text-rosewood ring-1 ring-line">
        <AlertTriangle className="h-7 w-7" aria-hidden />
      </span>
      <h1 className="mt-4 font-heading text-2xl font-semibold">Something went wrong</h1>
      <p className="mt-2 text-[15px] text-ink-soft">
        This page couldn’t be loaded — the database may be temporarily unavailable. Your
        session is fine; please try again in a moment.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
        <AppButton onPress={() => retry()}>
          <RotateCcw className="mr-1.5 h-4 w-4" aria-hidden /> Try again
        </AppButton>
        <Link
          href="/"
          className="inline-flex h-10 items-center rounded-xl px-4 font-semibold ring-1 ring-line transition hover:bg-paper"
        >
          Go to homepage
        </Link>
      </div>
    </main>
  );
}
