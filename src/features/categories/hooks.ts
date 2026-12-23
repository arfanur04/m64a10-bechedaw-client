"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchCategories, fetchCategory } from "@/features/categories/api";

export function useCategories() {
  return useQuery({ queryKey: ["categories"], queryFn: fetchCategories });
}

export function useCategory(id: string) {
  return useQuery({
    queryKey: ["categories", id],
    queryFn: () => fetchCategory(id),
    enabled: Boolean(id),
  });
}
