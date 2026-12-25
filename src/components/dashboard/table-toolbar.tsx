"use client";

import { Search } from "lucide-react";
import { inputClass } from "@/components/ui/field";

interface TableToolbarProps {
  search: string;
  onSearch: (value: string) => void;
  searchPlaceholder?: string;
  filterLabel?: string;
  filterValue?: string;
  filterOptions?: Array<{ value: string; label: string }>;
  onFilter?: (value: string) => void;
  /** Extra controls rendered after the main filter (e.g. sort, secondary filters, dates). */
  children?: React.ReactNode;
}

export function TableToolbar({ search, onSearch, searchPlaceholder = "Name, email or ID", filterLabel, filterValue, filterOptions, onFilter, children }: TableToolbarProps) {
  return (
    <div className={children ? "mb-4 grid gap-3 sm:grid-cols-[1fr_220px_auto]" : "mb-4 grid gap-3 sm:grid-cols-[1fr_220px]"}>
      <label className="relative block">
        <span className="sr-only">Search</span>
        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink/40" aria-hidden />
        <input value={search} onChange={(e) => onSearch(e.target.value)} placeholder={searchPlaceholder} className={`${inputClass} pl-9`} type="search" />
      </label>
      {filterOptions && onFilter ? (
        <label className="block">
          <span className="sr-only">{filterLabel ?? "Filter"}</span>
          <select value={filterValue ?? ""} onChange={(e) => onFilter(e.target.value)} className={inputClass} aria-label={filterLabel ?? "Filter"}>
            {filterOptions.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </label>
      ) : null}
      {children}
    </div>
  );
}
