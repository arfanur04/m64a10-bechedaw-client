/** SVG image URLs (e.g. seeded placeholder images) must bypass the Next.js
 *  image optimizer, which refuses SVG by default. */
export function needsUnoptimized(src: string | undefined | null): boolean {
  if (!src) return false;
  try {
    return new URL(src).pathname.toLowerCase().endsWith(".svg");
  } catch {
    return src.split("?")[0].toLowerCase().endsWith(".svg");
  }
}
