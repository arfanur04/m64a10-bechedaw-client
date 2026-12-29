"use client";

import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Image as ImageIcon, Pencil, Plus, Trash2, X } from "lucide-react";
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
import { Lightbox } from "@/components/ui/lightbox";
import { useFilePreviewUrl } from "@/components/ui/file-preview";
import { StatusBadge } from "@/components/ui/status-badge";
import { apiErrorMessage } from "@/lib/errors";

export default function AdminCategoriesPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Category | null>(null);
  const [toDelete, setToDelete] = useState<Category | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const imagePreview = useFilePreviewUrl(imageFile);
  const [existingImage, setExistingImage] = useState<string | null>(null);
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const clearImageSelection = () => {
    setImageFile(null);
    setExistingImage(null);
    if (imageInputRef.current) imageInputRef.current.value = "";
  };

  const removeFormImage = () => {
    if (imageFile) {
      setImageFile(null);
      if (imageInputRef.current) imageInputRef.current.value = "";
    } else {
      setExistingImage(null);
    }
  };
  const { data, isLoading, isError, refetch } = useCategories({ search: search || undefined });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CategoryInput>({ resolver: zodResolver(categorySchema), defaultValues: { isActive: true } });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["categories"] });

  const saveMutation = useMutation({
    mutationFn: async (values: CategoryInput) => {
      const formData = new FormData();
      formData.set("name", values.name);
      if (values.description) formData.set("description", values.description);
      formData.set("isActive", String(values.isActive ?? true));
      if (imageFile) {
        formData.append("imageFile", imageFile);
      } else if (editing) {
        // Retained current image URL, or "" to clear it.
        formData.set("image", existingImage ?? "");
      }
      if (editing) return updateCategory(editing._id, formData);
      return createCategory(formData);
    },
    onSuccess: () => {
      toast.success(editing ? "Category updated" : "Category created");
      setEditing(null);
      clearImageSelection();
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
    setExistingImage(c.image ?? null);
    setImageFile(null);
    if (imageInputRef.current) imageInputRef.current.value = "";
    reset({ name: c.name, description: c.description ?? "", image: "", isActive: c.isActive });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const rows = data ?? [];

  return (
    <div>
      <PageTitle title="Categories" subtitle="Admin account" />
      <form onSubmit={handleSubmit((v) => saveMutation.mutate(v))} className="mb-6 grid grid-cols-1 gap-4 rounded-2xl bg-white p-6 ring-1 ring-line sm:grid-cols-2" noValidate>
        <p className="font-heading text-lg font-semibold sm:col-span-2">
          {editing ? `Edit “${editing.name}”` : "Add new category"}
        </p>
        <Field label="Image and name" htmlFor="cat-name" error={errors.name?.message}>
          <input id="cat-name" placeholder="Electronics" className={inputClass} {...register("name")} />
        </Field>
        <Field label="Description" htmlFor="cat-desc" error={errors.description?.message}>
          <input id="cat-desc" placeholder="Phones, laptops" className={inputClass} {...register("description")} />
        </Field>
        <Field label="Image (optional)" htmlFor="cat-image-file" hint="jpeg, png or webp — click the photo to preview, × removes it">
          <input
            id="cat-image-file"
            ref={imageInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className={inputClass}
            onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
          />
          {imagePreview || existingImage ? (
            <span className="relative mt-2 inline-block shrink-0">
              <button
                type="button"
                onClick={() => setLightboxSrc(imagePreview ?? existingImage)}
                aria-label="Preview category image"
                title="Preview image"
                className="block h-20 w-24 cursor-pointer overflow-hidden rounded-xl ring-1 ring-line transition hover:ring-marigold"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={imagePreview ?? existingImage ?? undefined} alt="Category image" className="h-full w-full object-cover" />
              </button>
              <button
                type="button"
                aria-label="Remove category image"
                title="Remove image"
                onClick={removeFormImage}
                className="absolute -top-1.5 -right-1.5 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-ink text-white shadow transition hover:bg-rosewood"
              >
                <X className="h-3 w-3" aria-hidden />
              </button>
            </span>
          ) : null}
        </Field>
        <label className="flex items-end gap-2 pb-2.5 text-[15px] font-medium">
          <input type="checkbox" className="h-4.5 w-4.5 accent-[#f5b700]" {...register("isActive")} /> Active
        </label>
        <div className="flex flex-wrap gap-2 sm:col-span-2">
          <AppButton type="submit" isPending={isSubmitting || saveMutation.isPending} isDisabled={isSubmitting || saveMutation.isPending}>
            {editing ? "Save changes" : <><Plus className="mr-1.5 h-4.5 w-4.5" aria-hidden /> Add category</>}
          </AppButton>
          {editing ? (
            <AppButton type="button" variant="secondary" onPress={() => { setEditing(null); clearImageSelection(); reset({ name: "", description: "", image: "", isActive: true }); }}>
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
        <div className="relative overflow-x-auto rounded-2xl bg-white ring-1 ring-line">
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
                  <td className="px-4 py-3">
                    <span className="flex items-center gap-3">
                      {c.image ? (
                        <button
                          type="button"
                          onClick={() => setLightboxSrc(c.image as string)}
                          aria-label={`View ${c.name} image`}
                          title="Preview image"
                          className="block h-10 w-10 shrink-0 cursor-pointer overflow-hidden rounded-lg ring-1 ring-line transition hover:ring-marigold"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={c.image} alt="" className="h-full w-full object-cover" />
                        </button>
                      ) : (
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-paper text-ink-soft ring-1 ring-line" aria-hidden>
                          <ImageIcon className="h-5 w-5" />
                        </span>
                      )}
                      <span className="font-medium break-words">{c.name}</span>
                    </span>
                  </td>
                  <td className="px-4 py-3">{c.description ?? "—"}</td>
                  <td className="px-4 py-3">{c.listingCount ?? 0}</td>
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
      {lightboxSrc ? (
        <Lightbox label="Category image" onClose={() => setLightboxSrc(null)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={lightboxSrc} alt="Category image" className="max-h-[88vh] w-auto max-w-full rounded-xl object-contain" />
        </Lightbox>
      ) : null}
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
