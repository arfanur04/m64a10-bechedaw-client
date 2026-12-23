"use client";

import { useEffect } from "react";
import { ErrorState } from "@/components/ui/states";

export default function AppError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto max-w-xl px-4 py-20">
      <ErrorState title="Something went wrong" message="An unexpected error occurred. Please try again." onRetry={retry} />
    </main>
  );
}
