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

/** Old seeded listings point at placehold.co text placeholders — treat them as no photo. */
export function isPlaceholderImage(src: string | undefined | null): boolean {
  if (!src) return true;
  try {
    return new URL(src).hostname === "placehold.co";
  } catch {
    return src.toLowerCase().includes("placehold.co");
  }
}

const FALLBACK_BY_CATEGORY: Array<{ match: RegExp; image: string }> = [
  { match: /phone|iphone|samsung|xiaomi|redmi|pixel|galaxy/i, image: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=800&q=80" },
  { match: /laptop|macbook|notebook|computer/i, image: "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=800&q=80" },
  { match: /bike|bicycle|motorbike|motorcycle|yamaha|hero/i, image: "https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=800&q=80" },
  { match: /furniture|chair|table|sofa|desk|bed/i, image: "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=800&q=80" },
  { match: /fashion|jacket|shirt|dress|shoe|sneaker/i, image: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=800&q=80" },
  { match: /appliance|refrigerator|fridge|rice cooker|washing|oven/i, image: "https://images.unsplash.com/photo-1571175443880-49e1d25b2bc5?auto=format&fit=crop&w=800&q=80" },
  { match: /book|hsc|physics|chemistry/i, image: "https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=800&q=80" },
  { match: /watch/i, image: "https://images.unsplash.com/photo-1523170335258-f5ed11844a49?auto=format&fit=crop&w=800&q=80" },
];

/** Real photo used when a listing has no photo yet, or only an old placeholder one. */
export function fallbackListingImage(title: string, categoryName?: string): string {
  const haystack = `${categoryName ?? ""} ${title}`;
  return FALLBACK_BY_CATEGORY.find((f) => f.match.test(haystack))?.image ?? FALLBACK_BY_CATEGORY[0].image;
}

/** First real photo of a listing, falling back to a category photo when there is none. */
export function resolveListingImage(
  images: string[] | undefined | null,
  title: string,
  categoryName?: string,
): string {
  const real = (images ?? []).find((src) => !isPlaceholderImage(src));
  return real ?? fallbackListingImage(title, categoryName);
}
