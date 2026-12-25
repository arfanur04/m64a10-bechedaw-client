import { api } from "@/lib/api-client";
import type { Category } from "@/features/shared/types";

export function fetchCategories(params?: { search?: string }) {
  return api.get<Category[]>("/categories", params, false);
}

export function fetchCategory(id: string) {
  return api.get<Category>(`/categories/${id}`, undefined, false);
}

export function createCategory(body: { name: string; description?: string; image?: string; isActive?: boolean }) {
  return api.post<Category>("/categories", body);
}

export function updateCategory(id: string, body: Partial<{ name: string; description: string; image: string; isActive: boolean }>) {
  return api.patch<Category>(`/categories/${id}`, body);
}

export function deleteCategory(id: string) {
  return api.del(`/categories/${id}`);
}
