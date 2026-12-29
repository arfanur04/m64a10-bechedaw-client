"use client";

import { Suspense, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "@heroui/react";
import { CreditCard, Package } from "lucide-react";
import { useSession } from "@/lib/auth-client";
import { useListing } from "@/features/listings/hooks";
import { checkout } from "@/features/orders/api";
import { shippingSchema, type ShippingInput } from "@/features/shared/schemas";
import { Field, inputClass } from "@/components/ui/field";
import { AppButton } from "@/components/ui/button";
import { ErrorState, PageTitle } from "@/components/ui/states";
import { PriceTag } from "@/components/ui/price-tag";
import { conditionLabel, formatBDT } from "@/lib/format";
import { needsUnoptimized } from "@/lib/image-utils";

function CheckoutForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const listingId = searchParams.get("listingId") ?? "";
  const { data: session, isPending: sessionPending } = useSession();
  const { data: listing, isLoading, isError } = useListing(listingId);

  useEffect(() => {
    if (!sessionPending && !session?.user) {
      router.replace(`/login?callbackUrl=${encodeURIComponent(`/checkout?listingId=${listingId}`)}`);
    }
  }, [session, sessionPending, router, listingId]);

  // Admins cannot buy (the server also enforces 403 on order/checkout creation).
  useEffect(() => {
    if (!sessionPending && (session?.user as { role?: string } | undefined)?.role === "admin") {
      router.replace("/unauthorized");
    }
  }, [session, sessionPending, router]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ShippingInput>({ resolver: zodResolver(shippingSchema) });

  if (!listingId) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <ErrorState title="No listing selected" message="Choose a listing to check out." />
        <div className="mt-4 text-center">
          <Link href="/listings" className="font-semibold text-pine hover:underline">Browse listings</Link>
        </div>
      </main>
    );
  }

  if (isLoading) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <div className="h-96 animate-pulse rounded-3xl bg-white ring-1 ring-line" />
      </main>
    );
  }

  if (isError || !listing) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <ErrorState title="Listing unavailable" message="This listing could not be loaded. It may have sold already." />
      </main>
    );
  }

  const onSubmit = async (values: ShippingInput) => {
    try {
      const result = await checkout({
        listingId: listing._id,
        shippingAddress: {
          name: values.name,
          phone: values.phone,
          address: values.address,
          ...(values.city ? { city: values.city } : {}),
          ...(values.notes ? { notes: values.notes } : {}),
        },
      });
      toast.success("Redirecting to Stripe Checkout…");
      window.location.assign(result.checkoutUrl);
    } catch (e) {
      toast.danger("Checkout failed", { description: e instanceof Error ? e.message : "Please try again" });
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <PageTitle title="Checkout" subtitle="Your payment is verified by our server after Stripe." />
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_380px]">
        <form onSubmit={handleSubmit(onSubmit)} className="min-w-0 space-y-4 rounded-3xl bg-white p-6 ring-1 ring-line" noValidate>
          <Field label="Email" htmlFor="ship-email" hint="Your account email, used for order updates">
            <input id="ship-email" type="email" autoComplete="email" value={session?.user?.email ?? ""} readOnly disabled className={inputClass} />
          </Field>
          <Field label="Full name" htmlFor="ship-name" error={errors.name?.message} hint="Receiver name">
            <input id="ship-name" placeholder="Receiver name" autoComplete="name" className={inputClass} {...register("name")} />
          </Field>
          <Field label="Phone" htmlFor="ship-phone" error={errors.phone?.message}>
            <input id="ship-phone" placeholder="01XXXXXXXXX" autoComplete="tel" className={inputClass} {...register("phone")} />
          </Field>
          <Field label="Address" htmlFor="ship-address" error={errors.address?.message}>
            <textarea id="ship-address" rows={3} placeholder="House, road, area, district" autoComplete="street-address" className={inputClass} {...register("address")} />
          </Field>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="City (optional)" htmlFor="ship-city" error={errors.city?.message}>
              <input id="ship-city" placeholder="Dhaka" className={inputClass} {...register("city")} />
            </Field>
            <Field label="Notes (optional)" htmlFor="ship-notes" error={errors.notes?.message}>
              <input id="ship-notes" placeholder="Any delivery note" className={inputClass} {...register("notes")} />
            </Field>
          </div>
          <fieldset>
            <legend className="mb-2 text-sm font-semibold">Payment method</legend>
            <div className="flex items-center gap-3 rounded-xl bg-paper px-4 py-3 ring-1 ring-line">
              <CreditCard className="h-5 w-5 text-pine" aria-hidden />
              <span><span className="font-semibold">Stripe Checkout</span><span className="block text-sm text-ink-soft">Card payments verified on the server</span></span>
              <span className="ml-auto h-4 w-4 rounded-full border-4 border-marigold bg-white" aria-hidden />
            </div>
          </fieldset>
          <AppButton type="submit" size="lg" className="w-full" isPending={isSubmitting} isDisabled={isSubmitting}>
            Pay {formatBDT(listing.price)}
          </AppButton>
          <p className="text-center text-xs text-ink-soft">Only the listing and your shipping address are sent to checkout. The price is read from our database.</p>
        </form>

        <aside className="h-fit rounded-3xl bg-white p-6 ring-1 ring-line" aria-label="Order summary">
          <h2 className="font-heading text-lg font-semibold">Order summary</h2>
          <div className="mt-4 flex gap-4">
            <div className="relative h-20 w-24 shrink-0 overflow-hidden rounded-xl bg-paper">
              {listing.images?.[0] ? (
                <Image src={listing.images[0]} alt={listing.title} fill unoptimized={needsUnoptimized(listing.images[0])} sizes="96px" className="object-cover" />
              ) : (
                <span className="flex h-full w-full items-center justify-center text-ink/25"><Package className="h-8 w-8" aria-hidden /></span>
              )}
            </div>
            <div className="min-w-0">
              <p className="font-heading font-semibold break-words">{listing.title}</p>
              <p className="text-sm break-words text-ink-soft">{conditionLabel(listing.condition)} · {listing.location}</p>
              <p className="mt-1"><PriceTag>{formatBDT(listing.price)}</PriceTag></p>
            </div>
          </div>
          <dl className="mt-5 space-y-2 border-t border-line pt-4 text-[15px]">
            <div className="flex justify-between"><dt className="text-ink-soft">Item total</dt><dd>{formatBDT(listing.price)}</dd></div>
            <div className="flex justify-between font-heading text-lg font-bold"><dt>Total</dt><dd>{formatBDT(listing.price)}</dd></div>
          </dl>
        </aside>
      </div>
    </main>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
          <div className="h-96 animate-pulse rounded-3xl bg-white ring-1 ring-line" />
        </main>
      }
    >
      <CheckoutForm />
    </Suspense>
  );
}
