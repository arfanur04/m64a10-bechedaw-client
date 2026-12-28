"use client";

import type { MouseEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Tag } from "lucide-react";
import { cn } from "@/lib/cn";

export function Logo({ dark = false, className }: { dark?: boolean; className?: string }) {
  const pathname = usePathname();

  // Already on the home page: smooth-scroll to the top instead of re-navigating.
  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (pathname !== "/") return;
    e.preventDefault();
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  };

  return (
    <Link href="/" onClick={onClick} className={cn("inline-flex items-center gap-1.5 sm:gap-2", className)} aria-label="Bechedaw.com home">
      <span className="price-tag-shape inline-flex h-9 items-center bg-marigold px-2 text-ink sm:pr-3 sm:pl-2.5">
        <Tag className="h-4.5 w-4.5" aria-hidden />
      </span>
      <span className={cn("font-heading text-base font-bold tracking-tight sm:text-xl", dark ? "text-white" : "text-ink")}>
        Bechedaw<span className="text-marigold-dark">.com</span>
      </span>
    </Link>
  );
}
