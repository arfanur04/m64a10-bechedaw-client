import { cn } from "@/lib/cn";

const tone: Record<string, string> = {
  active: "bg-pine/10 text-pine ring-pine/30",
  approved: "bg-pine/10 text-pine ring-pine/30",
  paid: "bg-pine/10 text-pine ring-pine/30",
  delivered: "bg-pine/10 text-pine ring-pine/30",
  shipped: "bg-ink/8 text-ink ring-ink/20",
  confirmed: "bg-ink/8 text-ink ring-ink/20",
  pending: "bg-marigold/20 text-ink ring-marigold/50",
  unpaid: "bg-marigold/20 text-ink ring-marigold/50",
  featured: "bg-marigold text-ink ring-marigold",
  rejected: "bg-rosewood/10 text-rosewood ring-rosewood/30",
  failed: "bg-rosewood/10 text-rosewood ring-rosewood/30",
  cancelled: "bg-ink/8 text-ink-soft ring-line",
  refunded: "bg-rosewood/10 text-rosewood ring-rosewood/30",
  sold: "bg-ink text-white ring-ink",
  new: "bg-pine/10 text-pine ring-pine/30",
};

export function StatusBadge({ value, label }: { value: string; label?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ring-1",
        tone[value] ?? "bg-paper text-ink ring-line",
      )}
    >
      {label ?? value}
    </span>
  );
}
