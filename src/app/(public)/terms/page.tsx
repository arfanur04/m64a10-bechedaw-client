import { PriceTag } from "@/components/ui/price-tag";

export const metadata = { title: "Terms" };

const SECTIONS = [
  {
    title: "1. Buying and selling",
    body: "Bechedaw is a marketplace for pre-owned goods in Bangladesh. Only approved sellers may list items, and every new listing is reviewed by an admin before it becomes visible to buyers. Prices are shown in BDT (৳) and are set by the seller.",
  },
  {
    title: "2. Payments",
    body: "Payments are processed through Stripe Checkout. A listing is reserved for you while checkout is in progress, and an order is confirmed only after the payment is verified on our server. Prices are read from our database at checkout — never from the browser.",
  },
  {
    title: "3. Orders, shipping and delivery",
    body: "After payment, the seller ships the item and you confirm delivery once it arrives. Order statuses move from pending to confirmed, shipped and delivered. You can request a refund on a paid order from your dashboard; refunds are processed by an admin through Stripe.",
  },
  {
    title: "4. Reviews",
    body: "You may leave one review per delivered order. Reviews must be honest and related to the item and seller. Bechedaw may remove abusive or misleading reviews.",
  },
  {
    title: "5. Accounts and roles",
    body: "Accounts have buyer, seller and admin roles. Role changes and seller approvals are made by admins only. Accounts that misuse the marketplace may be banned.",
  },
  {
    title: "6. Contact",
    body: "Questions about these terms? Email hello@bechedaw.com or call +880 1700-000000.",
  },
];

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <PriceTag>Terms</PriceTag>
      <h1 className="mt-5 text-4xl font-bold">Terms of use</h1>
      <div className="mt-8 space-y-8">
        {SECTIONS.map((s) => (
          <section key={s.title}>
            <h2 className="font-heading text-xl font-semibold">{s.title}</h2>
            <p className="mt-2 leading-relaxed text-ink-soft">{s.body}</p>
          </section>
        ))}
      </div>
    </main>
  );
}
