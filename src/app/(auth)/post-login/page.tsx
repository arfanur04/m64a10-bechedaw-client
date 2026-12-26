"use client";

import { Suspense, useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "@heroui/react";
import { GOOGLE_WELCOME_KEY, useSession } from "@/lib/auth-client";
import { resolvePostLoginPath } from "@/features/auth/redirect";

/**
 * Landing page for the Google OAuth callback. The user's role only exists
 * once the OAuth session does, so vetting a role-restricted return address
 * ("next") happens here before forwarding. No "next" (or a rejected one,
 * or no session) goes to the home page.
 */
function PostLoginRedirect() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session, isPending } = useSession();
  const startedRef = useRef(false);
  const next = searchParams.get("next");
  const user = session?.user;

  useEffect(() => {
    if (isPending || startedRef.current) return;
    startedRef.current = true;
    void (async () => {
      const destination = user ? await resolvePostLoginPath(next) : "/";
      // The home page shows the welcome toast itself; consume the pending
      // flag here only when forwarding somewhere else, so it isn't lost.
      if (destination !== "/") {
        try {
          if (sessionStorage.getItem(GOOGLE_WELCOME_KEY) === "1") {
            sessionStorage.removeItem(GOOGLE_WELCOME_KEY);
            if (user) toast.success("Welcome back");
          }
        } catch {
          // Storage unavailable: no toast.
        }
      }
      router.replace(destination);
    })();
  }, [isPending, user, next, router]);

  return (
    <main className="mx-auto w-full max-w-md px-4 py-14" aria-hidden>
      <div className="h-64 animate-pulse rounded-3xl bg-white ring-1 ring-line" />
    </main>
  );
}

export default function PostLoginPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-md px-4 py-14" aria-hidden>
          <div className="h-64 animate-pulse rounded-3xl bg-white ring-1 ring-line" />
        </main>
      }
    >
      <PostLoginRedirect />
    </Suspense>
  );
}
