/**
 * SVG image URLs must bypass the Next.js image optimizer, which refuses SVG
 * by default. Seeded placeholder images (placehold.co) serve SVG from URLs
 * like /800x600?text=Watches with no .svg extension, so match the host too.
 */
export function needsUnoptimized(src: string | undefined | null): boolean {
  if (!src) return false;
  try {
    const url = new URL(src);
    return url.hostname === "placehold.co" || url.pathname.toLowerCase().endsWith(".svg");
  } catch {
    const lower = src.toLowerCase();
    return lower.includes("placehold.co") || lower.split("?")[0].endsWith(".svg");
  }
}
