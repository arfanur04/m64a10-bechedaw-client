"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "@heroui/react";
import { GOOGLE_WELCOME_KEY, signIn } from "@/lib/auth-client";
import { clearTokenCache } from "@/lib/api-client";
import { loginSchema, type LoginInput } from "@/features/auth/schemas";
import { resolvePostLoginPath } from "@/features/auth/redirect";
import { safeInternalPath } from "@/features/auth/return-path";
import { Field, inputClass } from "@/components/ui/field";
import { PasswordInput } from "@/components/ui/password-input";
import { AppButton } from "@/components/ui/button";
import { PriceTag } from "@/components/ui/price-tag";

function GoogleButton({ returnPath }: { returnPath: string | null }) {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    fetch("/api/auth-config")
      .then((r) => r.json())
      .then((d) => setEnabled(Boolean(d.google)))
      .catch(() => setEnabled(false));
  }, []);
  if (!enabled) return null;
  return (
    <button
      type="button"
      onClick={() => {
        try {
          sessionStorage.setItem(GOOGLE_WELCOME_KEY, "1");
        } catch {
          // Storage unavailable (private mode): fall through without the welcome toast.
        }
        // Land on /post-login first: the role (needed to vet a dashboard
        // return address) is only known once the OAuth session exists.
        const callbackURL = returnPath ? `/post-login?next=${encodeURIComponent(returnPath)}` : "/post-login";
        void signIn.social({ provider: "google", callbackURL });
      }}
      className="flex h-11 w-full items-center justify-center gap-2.5 rounded-xl bg-white font-semibold ring-1 ring-line transition hover:bg-paper"
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
        <path fill="#4285F4" d="M22.6 12.3c0-.8-.1-1.5-.2-2.3H12v4.3h5.9c-.3 1.4-1.1 2.6-2.3 3.4v2.8h3.7c2.1-2 3.3-4.9 3.3-8.2z" />
        <path fill="#34A853" d="M12 23c3.1 0 5.7-1 7.6-2.8l-3.7-2.8c-1 .7-2.3 1.1-3.9 1.1-3 0-5.5-2-6.4-4.7H1.7v2.9C3.6 20.5 7.5 23 12 23z" />
        <path fill="#FBBC05" d="M5.6 13.8c-.2-.7-.4-1.4-.4-2.1s.1-1.4.4-2.1V6.7H1.7A11 11 0 0 0 1 12c0 1.8.4 3.5 1.2 5l3.4-2.9z" />
        <path fill="#EA4335" d="M12 5.4c1.7 0 3.2.6 4.4 1.7l3.3-3.3C17.7 2.1 15.1 1 12 1 7.5 1 3.6 3.5 1.7 7.3l3.9 2.9c.9-2.7 3.4-4.8 6.4-4.8z" />
      </svg>
      Continue with Google
    </button>
  );
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") ?? searchParams.get("redirect");
  const returnPath = safeInternalPath(callbackUrl);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (values: LoginInput) => {
    const { error } = await signIn.email({ email: values.email, password: values.password });
    if (error) {
      toast.danger("Login failed", { description: error.message ?? "Check your email and password" });
      return;
    }
    clearTokenCache();
    toast.success("Welcome back");
    const path = await resolvePostLoginPath(returnPath);
    router.push(path);
    router.refresh();
  };

  return (
    <main className="mx-auto w-full max-w-md px-4 py-14">
      <PriceTag>Welcome back</PriceTag>
      <h1 className="mt-4 text-3xl font-bold">Log in to Bechedaw</h1>
      <p className="mt-1.5 text-ink-soft">Continue with Google too — or use your email below.</p>
      <div className="mt-6">
        <GoogleButton returnPath={returnPath} />
      </div>
      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4 rounded-3xl bg-white p-6 ring-1 ring-line" noValidate>
        <Field label="Email" htmlFor="login-email" error={errors.email?.message}>
          <input id="login-email" type="email" suppressHydrationWarning autoComplete="email" placeholder="you@example.com" className={inputClass} {...register("email")} />
        </Field>
        <Field label="Password" htmlFor="login-password" error={errors.password?.message}>
          <PasswordInput id="login-password" autoComplete="current-password" placeholder="Your password" {...register("password")} />
        </Field>
        <AppButton type="submit" className="w-full" isPending={isSubmitting} isDisabled={isSubmitting}>
          Log in
        </AppButton>
        <p className="text-center text-sm text-ink-soft">
          New to Bechedaw?{" "}
          <Link href="/register" className="font-semibold text-pine hover:underline">
            Create an account
          </Link>
        </p>
      </form>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
