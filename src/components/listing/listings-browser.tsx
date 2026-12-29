"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal } from "lucide-react";
import { useCategories, useCategory } from "@/features/categories/hooks";
import { useListings } from "@/features/listings/hooks";
import { ListingCard } from "@/components/listing/listing-card";
import { EmptyState, ErrorState, SkeletonGrid } from "@/components/ui/states";
import { AppButton } from "@/components/ui/button";
import { Field, inputClass } from "@/components/ui/field";
import { Pagination } from "@/components/ui/pagination";
import { CONDITIONS } from "@/features/listings/schemas";
import { cn } from "@/lib/cn";

interface ListingsBrowserProps {
  presetCategoryId?: string;
  defaultTitle?: string;
}

export function ListingsBrowser({ presetCategoryId, defaultTitle = "Browse listings" }: ListingsBrowserProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { data: categories } = useCategories();
  const presetCategory = useCategory(presetCategoryId ?? "");

  const urlCategoryId = searchParams.get("categoryId") ?? presetCategoryId ?? "";
  const applied = {
    search: searchParams.get("search") ?? "",
    categoryId: urlCategoryId,
    minPrice: searchParams.get("minPrice") ? Number(searchParams.get("minPrice")) : undefined,
    maxPrice: searchParams.get("maxPrice") ? Number(searchParams.get("maxPrice")) : undefined,
    condition: searchParams.get("condition") ?? "",
    location: searchParams.get("location") ?? "",
    sort: searchParams.get("sort") ?? "newest",
    page: searchParams.get("page") ? Number(searchParams.get("page")) : 1,
    limit: 12,
  };

  const [search, setSearch] = useState(applied.search);
  const [categoryId, setCategoryId] = useState(applied.categoryId);
  const [minPrice, setMinPrice] = useState(searchParams.get("minPrice") ?? "");
  const [maxPrice, setMaxPrice] = useState(searchParams.get("maxPrice") ?? "");
  const [condition, setCondition] = useState(applied.condition);
  const [location, setLocation] = useState(applied.location);
  const [sort, setSort] = useState(applied.sort === "newest" ? "newest" : applied.sort);
  const [showFilters, setShowFilters] = useState(false);

  const { data, isLoading, isError, refetch, isFetching } = useListings(applied);
  const title = presetCategory.data?.name ?? defaultTitle;

  const pushParams = (next: Record<string, string | number | undefined>) => {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(next)) {
      if (v !== undefined && v !== "" && v !== "newest") params.set(k, String(v));
      else if (k === "sort" && v === "newest") params.set(k, "newest");
    }
    // Keep an explicit sort=newest in the URL for shareability, drop empties.
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  };

  const apply = (e: React.FormEvent) => {
    e.preventDefault();
    pushParams({
      search: search.trim() || undefined,
      categoryId: categoryId || undefined,
      minPrice: minPrice === "" ? undefined : Number(minPrice),
      maxPrice: maxPrice === "" ? undefined : Number(maxPrice),
      condition: condition || undefined,
      location: location.trim() || undefined,
      sort,
      page: 1,
    });
  };

  const clear = () => {
    setSearch("");
    setCategoryId(presetCategoryId ?? "");
    setMinPrice("");
    setMaxPrice("");
    setCondition("");
    setLocation("");
    setSort("newest");
    if (presetCategoryId) pushParams({ categoryId: presetCategoryId, sort: "newest", page: 1 });
    else router.push(pathname);
  };

  const onPage = (page: number) => {
    pushParams({
      search: applied.search || undefined,
      categoryId: applied.categoryId || undefined,
      minPrice: applied.minPrice,
      maxPrice: applied.maxPrice,
      condition: applied.condition || undefined,
      location: applied.location || undefined,
      sort: applied.sort,
      page,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">{title}</h1>
        <p className="mt-1 text-ink-soft" aria-live="polite">
          {isLoading ? "Loading listings…" : `${data?.meta.total ?? 0} items found`}
        </p>
      </div>

      <button
        type="button"
        onClick={() => setShowFilters((v) => !v)}
        aria-expanded={showFilters}
        className="mb-4 inline-flex h-11 items-center gap-2 rounded-xl bg-white px-4 font-semibold ring-1 ring-line lg:hidden"
      >
        <SlidersHorizontal className="h-5 w-5" aria-hidden /> {showFilters ? "Hide filters" : "Show filters"}
      </button>
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[280px_1fr]">
        <form onSubmit={apply} className={cn("h-fit space-y-4 rounded-2xl bg-white p-5 ring-1 ring-line lg:sticky lg:top-24", !showFilters && "hidden lg:block")} aria-label="Listing filters">
          <Field label="Search" htmlFor="filter-search">
            <span className="relative block">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink/40" aria-hidden />
              <input id="filter-search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Title or description" className={`${inputClass} pl-9`} />
            </span>
          </Field>
          <Field label="Category" htmlFor="filter-category">
            <select id="filter-category" value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className={inputClass}>
              <option value="">All categories</option>
              {(categories ?? []).map((c) => (
                <option key={c._id} value={c._id}>{c.name}</option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Minimum price" htmlFor="filter-min">
              <input id="filter-min" type="number" min={0} inputMode="numeric" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} placeholder="৳0" className={inputClass} />
            </Field>
            <Field label="Maximum price" htmlFor="filter-max">
              <input id="filter-max" type="number" min={0} inputMode="numeric" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} placeholder="৳50,000" className={inputClass} />
            </Field>
          </div>
          <Field label="Condition" htmlFor="filter-condition">
            <select id="filter-condition" value={condition} onChange={(e) => setCondition(e.target.value)} className={inputClass}>
              <option value="">Any condition</option>
              {CONDITIONS.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </Field>
          <Field label="Location" htmlFor="filter-location">
            <select id="filter-location" value={location} onChange={(e) => setLocation(e.target.value)} className={inputClass}>
              <option value="">All Bangladesh</option>
              {Array.from(new Set((data?.data ?? []).map((l) => l.location))).map((loc) => (
                <option key={loc} value={loc}>{loc}</option>
              ))}
              {location && !(data?.data ?? []).some((l) => l.location === location) ? <option value={location}>{location}</option> : null}
            </select>
          </Field>
          <Field label="Sort" htmlFor="filter-sort">
            <select id="filter-sort" value={sort} onChange={(e) => setSort(e.target.value)} className={inputClass}>
              <option value="newest">Newest</option>
              <option value="price_asc">Price: low to high</option>
              <option value="price_desc">Price: high to low</option>
              <option value="views">Most viewed</option>
            </select>
          </Field>
          <AppButton type="submit" className="w-full" isPending={isFetching}>
            Apply filters
          </AppButton>
          <AppButton type="button" variant="secondary" className="w-full" onPress={clear}>
            Clear filters
          </AppButton>
        </form>

        <section aria-label="Results" className="min-w-0">
          {isLoading ? (
            <SkeletonGrid count={9} />
          ) : isError ? (
            <ErrorState message="Listings could not be loaded. Check your connection and try again." onRetry={() => void refetch()} />
          ) : !data?.data.length ? (
            <EmptyState title="No listings match those filters" description="Try a wider price range, another category, or clear the filters." actionLabel="Clear filters" onAction={clear} />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {data.data.map((l, i) => (
                  <ListingCard key={l._id} listing={l} eager={i < 4} />
                ))}
              </div>
              <Pagination page={data.meta.page} totalPages={data.meta.totalPages} onPage={onPage} />
            </>
          )}
        </section>
      </div>
    </main>
  );
}
