"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { safeInternalPath } from "@/features/auth/return-path";

/**
 * Sent unauthenticated visitors from a protected page to /login carrying the
 * page they asked for, so login can return them there. Rendered by the
 * server dashboard layouts only when there is no session — a logged-in
 * refresh renders the page itself and never reaches this.
 */
export function LoginRedirect() {
  const router = useRouter();
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    const target = safeInternalPath(`${window.location.pathname}${window.location.search}`);
    router.replace(target && target !== "/" ? `/login?callbackUrl=${encodeURIComponent(target)}` : "/login");
  }, [router]);

  return (
    <main className="mx-auto w-full max-w-md px-4 py-14" aria-hidden>
      <div className="h-64 animate-pulse rounded-3xl bg-white ring-1 ring-line" />
    </main>
  );
}
