export function formatBDT(amount: number | undefined | null): string {
  if (amount === undefined || amount === null || Number.isNaN(amount)) return "৳0";
  return `৳${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(amount)}`;
}

export function formatDate(value: string | Date | undefined | null): string {
  if (!value) return "—";
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" }).format(d);
}

export function conditionLabel(condition: string | undefined | null): string {
  switch (condition) {
    case "like-new":
      return "Like new";
    case "used":
      return "Used";
    case "new":
      return "New";
    case "refurbished":
      return "Refurbished";
    default:
      return condition ?? "—";
  }
}

/** Short human id like the design mock's #BD-1042 (last 6 of the ObjectId). */
export function shortOrderId(id: string): string {
  return `#BD-${id.replace(/[^0-9a-f]/gi, "").slice(-6).toUpperCase()}`;
}
