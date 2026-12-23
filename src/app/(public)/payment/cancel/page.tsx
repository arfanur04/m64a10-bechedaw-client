import { redirect } from "next/navigation";

/** Alias: the API cancels to /payment/cancelled; support /payment/cancel too. */
export default async function PaymentCancelAlias({ searchParams }: { searchParams: Promise<{ orderId?: string }> }) {
  const params = await searchParams;
  const qs = params.orderId ? `?orderId=${encodeURIComponent(params.orderId)}` : "";
  redirect(`/payment/cancelled${qs}`);
}
