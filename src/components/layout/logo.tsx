import Link from "next/link";
import { Tag } from "lucide-react";
import { cn } from "@/lib/cn";

export function Logo({ dark = false, className }: { dark?: boolean; className?: string }) {
  return (
    <Link href="/" className={cn("inline-flex items-center gap-2", className)} aria-label="Bechedaw.com home">
      <span className="price-tag-shape inline-flex h-9 items-center bg-marigold pr-3 pl-2.5 text-ink">
        <Tag className="h-4.5 w-4.5" aria-hidden />
      </span>
      <span className={cn("font-heading text-xl font-bold tracking-tight", dark ? "text-white" : "text-ink")}>
        Bechedaw<span className="text-marigold-dark">.com</span>
      </span>
    </Link>
  );
}
