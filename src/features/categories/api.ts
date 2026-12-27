import { api } from "@/lib/api-client";
import type { Category } from "@/features/shared/types";

export function fetchCategories(params?: { search?: string }) {
  return api.get<Category[]>("/categories", params, false);
}

export function fetchCategory(id: string) {
  return api.get<Category>(`/categories/${id}`, undefined, false);
}

export function createCategory(body: FormData) {
  return api.postForm<Category>("/categories", body);
}

export function updateCategory(id: string, body: FormData) {
  return api.patchForm<Category>(`/categories/${id}`, body);
}

export function deleteCategory(id: string) {
  return api.del(`/categories/${id}`);
}
