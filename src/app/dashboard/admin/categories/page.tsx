"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "@heroui/react";
import { useCategories } from "@/features/categories/hooks";
import { createCategory, deleteCategory, updateCategory } from "@/features/categories/api";
import { categorySchema, type CategoryInput } from "@/features/shared/schemas";
import type { Category } from "@/features/shared/types";
import { TableToolbar } from "@/components/dashboard/table-toolbar";
import { EmptyState, ErrorState, PageTitle, SkeletonTable } from "@/components/ui/states";
import { Field, inputClass } from "@/components/ui/field";
import { AppButton } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { StatusBadge } from "@/components/ui/status-badge";
import { apiErrorMessage } from "@/lib/errors";

export default function AdminCategoriesPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Category | null>(null);
  const [toDelete, setToDelete] = useState<Category | null>(null);
  const { data, isLoading, isError, refetch } = useCategories();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CategoryInput>({ resolver: zodResolver(categorySchema), defaultValues: { isActive: true } });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["categories"] });

  const saveMutation = useMutation({
    mutationFn: async (values: CategoryInput) => {
      const body = {
        name: values.name,
        description: values.description || undefined,
        image: values.image || undefined,
        isActive: values.isActive ?? true,
      };
      if (editing) return updateCategory(editing._id, body);
      return createCategory(body);
    },
    onSuccess: () => {
      toast.success(editing ? "Category updated" : "Category created");
      setEditing(null);
      reset({ name: "", description: "", image: "", isActive: true });
      invalidate();
    },
    onError: (e) => toast.danger("Could not save category", { description: apiErrorMessage(e) }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteCategory(id),
    onSuccess: () => { toast.success("Category deleted"); invalidate(); },
    onError: (e) => toast.danger("Could not delete category", { description: apiErrorMessage(e) ?? "Categories with listings cannot be deleted." }),
  });

  const startEdit = (c: Category) => {
    setEditing(c);
    reset({ name: c.name, description: c.description ?? "", image: c.image ?? "", isActive: c.isActive });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const rows = (data ?? []).filter((c) => !search.trim() || c.name.toLowerCase().includes(search.trim().toLowerCase()) || (c.description ?? "").toLowerCase().includes(search.trim().toLowerCase()));

  return (
    <div>
      <PageTitle title="Categories" subtitle="Admin account" />
      <form onSubmit={handleSubmit((v) => saveMutation.mutate(v))} className="mb-6 grid gap-4 rounded-2xl bg-white p-6 ring-1 ring-line sm:grid-cols-2" noValidate>
        <p className="font-heading text-lg font-semibold sm:col-span-2">
          {editing ? `Edit “${editing.name}”` : "Add new category"}
        </p>
        <Field label="Image and name" htmlFor="cat-name" error={errors.name?.message}>
          <input id="cat-name" placeholder="Electronics" className={inputClass} {...register("name")} />
        </Field>
        <Field label="Description" htmlFor="cat-desc" error={errors.description?.message}>
          <input id="cat-desc" placeholder="Phones, laptops" className={inputClass} {...register("description")} />
        </Field>
        <Field label="Image URL (optional)" htmlFor="cat-image" error={errors.image?.message}>
          <input id="cat-image" type="url" placeholder="https://…" className={inputClass} {...register("image")} />
        </Field>
        <label className="flex items-end gap-2 pb-2.5 text-[15px] font-medium">
          <input type="checkbox" className="h-4.5 w-4.5 accent-[#f5b700]" {...register("isActive")} /> Active
        </label>
        <div className="flex flex-wrap gap-2 sm:col-span-2">
          <AppButton type="submit" isPending={isSubmitting || saveMutation.isPending} isDisabled={isSubmitting || saveMutation.isPending}>
            {editing ? "Save changes" : <><Plus className="mr-1.5 h-4.5 w-4.5" aria-hidden /> Add category</>}
          </AppButton>
          {editing ? (
            <AppButton type="button" variant="secondary" onPress={() => { setEditing(null); reset({ name: "", description: "", image: "", isActive: true }); }}>
              Cancel edit
            </AppButton>
          ) : null}
        </div>
      </form>

      <TableToolbar search={search} onSearch={setSearch} searchPlaceholder="Search categories" />
      {isLoading ? (
        <SkeletonTable rows={5} />
      ) : isError ? (
        <ErrorState message="Categories could not be loaded." onRetry={() => void refetch()} />
      ) : !rows.length ? (
        <EmptyState title="No categories found" description="Add your first category above." />
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-white ring-1 ring-line">
          <table className="w-full min-w-[720px] text-left text-[15px]">
            <thead>
              <tr className="border-b border-line text-sm text-ink-soft">
                <th scope="col" className="px-4 py-3 font-semibold">Image and name</th>
                <th scope="col" className="px-4 py-3 font-semibold">Description</th>
                <th scope="col" className="px-4 py-3 font-semibold">Listings</th>
                <th scope="col" className="px-4 py-3 font-semibold">State</th>
                <th scope="col" className="px-4 py-3 font-semibold">Edit</th>
                <th scope="col" className="px-4 py-3 font-semibold">Delete</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((c) => (
                <tr key={c._id}>
                  <td className="px-4 py-3 font-medium">{c.name}</td>
                  <td className="px-4 py-3">{c.description ?? "—"}</td>
                  <td className="px-4 py-3 text-ink-soft">—</td>
                  <td className="px-4 py-3"><StatusBadge value={c.isActive ? "active" : "pending"} label={c.isActive ? "Active" : "Inactive"} /></td>
                  <td className="px-4 py-3">
                    <button type="button" onClick={() => startEdit(c)} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-sm font-semibold ring-1 ring-line hover:bg-paper">
                      <Pencil className="h-4 w-4" aria-hidden /> Edit
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <button type="button" onClick={() => setToDelete(c)} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-rosewood ring-1 ring-rosewood/30 hover:bg-rosewood/5">
                      <Trash2 className="h-4 w-4" aria-hidden /> Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <ConfirmDialog
        isOpen={Boolean(toDelete)}
        title="Delete this category?"
        description={`“${toDelete?.name}” will be deleted. Categories with listings are locked and cannot be deleted.`}
        confirmLabel="Delete category"
        danger
        isPending={deleteMutation.isPending}
        onClose={() => setToDelete(null)}
        onConfirm={() => { if (toDelete) deleteMutation.mutate(toDelete._id); setToDelete(null); }}
      />
    </div>
  );
}
