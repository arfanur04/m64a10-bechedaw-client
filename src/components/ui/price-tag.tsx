import { cn } from "@/lib/cn";

interface PriceTagProps {
  children: React.ReactNode;
  className?: string;
  variant?: "marigold" | "ink" | "white";
}

/** Punched price-tag shape used for prices, step numbers and the logo. */
export function PriceTag({ children, className, variant = "marigold" }: PriceTagProps) {
  return (
    <span
      className={cn(
        "price-tag-shape relative inline-flex items-center gap-1.5 py-1 pr-4 pl-3 font-heading text-sm font-bold",
        variant === "marigold" && "bg-marigold text-ink",
        variant === "ink" && "bg-ink text-white",
        variant === "white" && "bg-white text-ink ring-1 ring-line",
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          "h-1.5 w-1.5 shrink-0 rounded-full ring-2",
          variant === "marigold" && "bg-ink/70 ring-marigold",
          variant === "ink" && "bg-marigold ring-ink",
          variant === "white" && "bg-marigold ring-white",
        )}
      />
      {children}
    </span>
  );
}
