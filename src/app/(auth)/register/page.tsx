"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "@heroui/react";
import { authClient, signUp } from "@/lib/auth-client";
import { clearTokenCache } from "@/lib/api-client";
import { onboardSeller, uploadAvatar } from "@/features/users/api";
import { registerSchema, type RegisterInput } from "@/features/auth/schemas";
import { Field, inputClass } from "@/components/ui/field";
import { PasswordInput } from "@/components/ui/password-input";
import { AppButton } from "@/components/ui/button";
import { PriceTag } from "@/components/ui/price-tag";
import { ClearablePreview, useFilePreviewUrl } from "@/components/ui/file-preview";
import { cn } from "@/lib/cn";

export default function RegisterPage() {
  const router = useRouter();
  const [avatar, setAvatar] = useState<File | null>(null);
  const avatarPreview = useFilePreviewUrl(avatar);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const clearAvatar = () => {
    setAvatar(null);
    if (avatarInputRef.current) avatarInputRef.current.value = "";
  };
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: { intent: "buy" },
  });
  const [intent, setIntent] = useState<"buy" | "sell">("buy");

  const onSubmit = async (values: RegisterInput) => {
    const { error } = await signUp.email({
      name: values.name,
      email: values.email,
      password: values.password,
      phone: values.phone,
    });
    if (error) {
      toast.danger("Registration failed", { description: error.message ?? "Please try again" });
      return;
    }
    clearTokenCache();

    // Profile image is uploaded via the API (Cloudinary) after the account
    // exists; only the short URL is stored — never a base64 data URL.
    if (avatar) {
      try {
        const updated = await uploadAvatar(avatar);
        if (updated.profileImage) await authClient.updateUser({ image: updated.profileImage });
      } catch {
        toast.warning("Profile photo skipped", { description: "Your account is ready — you can add a photo later in your profile." });
      }
    }

    if (values.intent === "sell") {
      try {
        await onboardSeller({});
        toast.success("Account created", { description: "Your seller application is pending admin approval." });
        router.push("/dashboard/seller");
      } catch (e) {
        toast.danger("Seller onboarding failed", {
          description: e instanceof Error ? e.message : "You can apply to sell from your dashboard.",
        });
        router.push("/dashboard/user/become-seller");
      }
    } else {
      toast.success("Account created — welcome to Bechedaw");
      router.push("/dashboard/user");
    }
    router.refresh();
  };

  return (
    <main className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1fr_460px]">
      <div className="hidden lg:block">
        <PriceTag>Join Bechedaw</PriceTag>
        <h1 className="mt-5 text-5xl leading-[1.05] font-bold">
          Good things deserve
          <br />a second owner.
        </h1>
        <p className="mt-4 max-w-md text-lg text-ink-soft">
          Create your account to buy checked pre-owned goods, or start selling to people near you.
        </p>
        <ul className="mt-8 space-y-3 text-[15px] text-ink-soft">
          <li>✓ Verified sellers, approved by an admin</li>
          <li>✓ Secure Stripe payments in BDT</li>
          <li>✓ Community reviews on every order</li>
        </ul>
      </div>

      <section aria-labelledby="register-heading" className="min-w-0">
        <h1 id="register-heading" className="text-3xl font-bold lg:sr-only">Create your account</h1>
        <p className="mt-1.5 text-ink-soft">Choose how you want to start.</p>
        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4 rounded-3xl bg-white p-6 ring-1 ring-line" noValidate>
          <fieldset>
            <legend className="mb-2 text-sm font-semibold">I want to</legend>
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="I want to">
              {[
                { value: "buy", label: "Buy" },
                { value: "sell", label: "Sell, needs admin approval" },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={intent === opt.value}
                  onClick={() => {
                    setIntent(opt.value as "buy" | "sell");
                    setValue("intent", opt.value as "buy" | "sell", { shouldValidate: true });
                  }}
                  className={cn(
                    "rounded-xl px-3 py-3 text-left text-sm font-semibold ring-1 transition",
                    intent === opt.value ? "bg-marigold text-ink ring-marigold" : "bg-white ring-line hover:bg-paper",
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <input type="hidden" {...register("intent")} />
            {errors.intent ? <p className="mt-1 text-sm text-rosewood">{errors.intent.message}</p> : null}
          </fieldset>

          <Field label="Name" htmlFor="register-name" error={errors.name?.message}>
            <input id="register-name" autoComplete="name" placeholder="Full name" className={inputClass} {...register("name")} />
          </Field>
          <Field label="Email" htmlFor="register-email" error={errors.email?.message}>
            <input id="register-email" type="email" suppressHydrationWarning autoComplete="email" placeholder="you@example.com" className={inputClass} {...register("email")} />
          </Field>
          <Field label="Phone" htmlFor="register-phone" error={errors.phone?.message}>
            <input id="register-phone" type="tel" autoComplete="tel" inputMode="tel" placeholder="01712-000000" className={inputClass} {...register("phone")} />
          </Field>
          <Field label="Password" htmlFor="register-password" error={errors.password?.message} hint="6+ characters, upper and lowercase">
            <PasswordInput id="register-password" autoComplete="new-password" placeholder="Choose a password" {...register("password")} />
          </Field>
          <Field label="Profile image" htmlFor="register-avatar" hint="Optional — uploaded after your account is created">
            <div className="flex items-center gap-3">
              <input
                id="register-avatar"
                ref={avatarInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className={cn(inputClass, "min-w-0 flex-1")}
                onChange={(e) => setAvatar(e.target.files?.[0] ?? null)}
              />
              {avatarPreview ? <ClearablePreview src={avatarPreview} alt="Selected profile" onClear={clearAvatar} className="h-12 w-12 rounded-full" /> : null}
            </div>
          </Field>

          <AppButton type="submit" className="w-full" isPending={isSubmitting} isDisabled={isSubmitting}>
            Create account
          </AppButton>
          <p className="text-center text-sm text-ink-soft">
            Already have an account?{" "}
            <Link href="/login" className="font-semibold text-pine hover:underline">
              Log in
            </Link>
          </p>
        </form>
      </section>
    </main>
  );
}
