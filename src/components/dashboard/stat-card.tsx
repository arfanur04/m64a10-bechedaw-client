import Link from "next/link";
import { cn } from "@/lib/cn";

export function StatCard({ label, value, hint, href }: { label: string; value: string; hint?: string; href?: string }) {
  const card = (
    <div
      className={cn(
        "h-full min-w-0 rounded-2xl bg-white p-5 ring-1 ring-line",
        href && "transition hover:ring-marigold hover:shadow-sm",
      )}
    >
      <p className="text-sm font-medium text-ink-soft">{label}</p>
      <p className="mt-1 min-w-0 font-heading text-2xl font-bold break-words sm:text-3xl">{value}</p>
      {hint ? <p className="mt-1 text-sm text-ink-soft">{hint}</p> : null}
    </div>
  );
  if (!href) return card;
  return (
    <Link href={href} aria-label={`${label}: ${value}`} className="block rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-marigold">
      {card}
    </Link>
  );
}
