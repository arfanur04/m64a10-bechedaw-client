"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "@heroui/react";
import { X } from "lucide-react";
import { useCategories } from "@/features/categories/hooks";
import { createListing, updateListing } from "@/features/listings/api";
import { listingSchema, CONDITIONS, type ListingInput } from "@/features/listings/schemas";
import type { Listing } from "@/features/shared/types";
import { listingCategoryId } from "@/features/shared/types";
import { Field, inputClass } from "@/components/ui/field";
import { AppButton } from "@/components/ui/button";
import { apiErrorMessage } from "@/lib/errors";
import { useFilePreviewUrls } from "@/components/ui/file-preview";
import { Lightbox } from "@/components/ui/lightbox";

const MAX_IMAGES = 5;

interface ListingFormProps {
  listing?: Listing;
}

export function ListingForm({ listing }: ListingFormProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: categories, isLoading: catsLoading } = useCategories();
  const [files, setFiles] = useState<File[]>([]);
  const filePreviews = useFilePreviewUrls(files);
  const [existingImages, setExistingImages] = useState<string[]>(listing?.images ?? []);
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);
  const imagesInputRef = useRef<HTMLInputElement>(null);
  const isEdit = Boolean(listing);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ListingInput>({
    resolver: zodResolver(listingSchema),
    defaultValues: listing
      ? {
          title: listing.title,
          description: listing.description,
          price: listing.price,
          categoryId: listingCategoryId(listing),
          condition: listing.condition,
          location: listing.location,
        }
      : { condition: "used" },
  });

  const onSubmit = async (values: ListingInput) => {
    const formData = new FormData();
    formData.set("title", values.title);
    formData.set("description", values.description);
    formData.set("price", String(values.price));
    formData.set("categoryId", values.categoryId);
    formData.set("condition", values.condition);
    formData.set("location", values.location);
    // On edit, send the retained current photos so × removals persist
    // (the server merges these with uploads).
    if (isEdit) formData.set("images", JSON.stringify(existingImages));
    files.forEach((f) => formData.append("images", f));
    try {
      if (isEdit && listing) {
        await updateListing(listing._id, formData);
        toast.success("Listing updated");
      } else {
        await createListing(formData);
        toast.success("Listing sent for approval", { description: "An admin approves it before buyers can see it." });
      }
      // Invalidate before navigating: with the global 30s staleTime the
      // listings queries would otherwise serve pre-save cache (router.refresh
      // only refreshes RSC, not the React Query cache).
      await queryClient.invalidateQueries({ queryKey: ["listings"] });
      router.push("/dashboard/seller/listings");
      router.refresh();
    } catch (e) {
      toast.danger("Could not save listing", { description: apiErrorMessage(e) });
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 rounded-2xl bg-white p-6 ring-1 ring-line" noValidate>
      <Field label="Title" htmlFor="listing-title" error={errors.title?.message}>
        <input id="listing-title" placeholder="What are you selling?" className={inputClass} {...register("title")} />
      </Field>
      <Field label="Description" htmlFor="listing-desc" error={errors.description?.message}>
        <textarea id="listing-desc" rows={5} placeholder="Age, faults and what is included" className={inputClass} {...register("description")} />
      </Field>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Category" htmlFor="listing-category" error={errors.categoryId?.message}>
          <select id="listing-category" className={inputClass} disabled={catsLoading} {...register("categoryId")}>
            <option value="">Choose one</option>
            {(categories ?? []).map((c) => (
              <option key={c._id} value={c._id}>{c.name}</option>
            ))}
          </select>
        </Field>
        <Field label="Condition" htmlFor="listing-condition" error={errors.condition?.message}>
          <select id="listing-condition" className={inputClass} {...register("condition")}>
            {CONDITIONS.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>
        </Field>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Price in ৳" htmlFor="listing-price" error={errors.price?.message}>
          <input id="listing-price" type="number" min={0} step="any" inputMode="decimal" placeholder="0" className={inputClass} {...register("price", { valueAsNumber: true })} />
        </Field>
        <Field label="Location" htmlFor="listing-location" error={errors.location?.message}>
          <input id="listing-location" placeholder="Area, district" className={inputClass} {...register("location")} />
        </Field>
      </div>
      <Field label="Images" htmlFor="listing-images" hint={`Up to ${MAX_IMAGES} photos total (jpeg, png, webp) — click a photo to preview it, × removes it`}>
        <input
          id="listing-images"
          ref={imagesInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className={inputClass}
          onChange={(e) => {
            const picked = Array.from(e.target.files ?? []);
            const room = Math.max(0, MAX_IMAGES - existingImages.length);
            if (picked.length > room) toast.warning(`Only the first ${room} new photo${room === 1 ? "" : "s"} will be used (${MAX_IMAGES} photos total)`);
            setFiles(picked.slice(0, room));
          }}
        />
      </Field>
      {filePreviews.length ? (
        <div>
          <p className="mb-2 text-sm font-semibold">Selected photos</p>
          <div className="flex flex-wrap gap-2">
            {filePreviews.map((src, i) => (
              <span key={i} className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => setLightboxSrc(src)}
                  aria-label="Preview selected photo"
                  title="Preview image"
                  className="block h-20 w-24 cursor-pointer overflow-hidden rounded-xl ring-1 ring-line transition hover:ring-marigold"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt={files[i]?.name ?? "Selected photo"} className="h-full w-full object-cover" />
                </button>
                <button
                  type="button"
                  aria-label="Remove selected photo"
                  title="Remove image"
                  onClick={() => {
                    setFiles((prev) => prev.filter((_, idx) => idx !== i));
                    if (imagesInputRef.current) imagesInputRef.current.value = "";
                  }}
                  className="absolute -top-1.5 -right-1.5 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-ink text-white shadow transition hover:bg-rosewood"
                >
                  <X className="h-3 w-3" aria-hidden />
                </button>
              </span>
            ))}
          </div>
        </div>
      ) : null}
      {isEdit && existingImages.length ? (
        <div>
          <p className="mb-2 text-sm font-semibold">Current photos</p>
          <div className="flex flex-wrap gap-2">
            {existingImages.map((src, i) => (
              <span key={src + i} className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => setLightboxSrc(src)}
                  aria-label="Preview current photo"
                  title="Preview image"
                  className="block h-20 w-24 cursor-pointer overflow-hidden rounded-xl ring-1 ring-line transition hover:ring-marigold"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="" className="h-full w-full object-cover" />
                </button>
                <button
                  type="button"
                  aria-label="Remove current photo"
                  title="Remove image"
                  onClick={() => setExistingImages((prev) => prev.filter((_, idx) => idx !== i))}
                  className="absolute -top-1.5 -right-1.5 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-ink text-white shadow transition hover:bg-rosewood"
                >
                  <X className="h-3 w-3" aria-hidden />
                </button>
              </span>
            ))}
          </div>
          <p className="mt-2 text-sm text-ink-soft">
            {files.length ? "New photos you picked will be added in front of these. " : ""}
            Click a photo to preview it, × to remove it — changes save with the listing.
          </p>
        </div>
      ) : null}
      <AppButton type="submit" isPending={isSubmitting} isDisabled={isSubmitting}>
        {isEdit ? "Save changes" : "Send for approval"}
      </AppButton>
      <p className="text-sm text-ink-soft">An admin approves it before buyers can see it. Items with confirmed orders keep their price.</p>

      {lightboxSrc ? (
        <Lightbox label="Listing photo" onClose={() => setLightboxSrc(null)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={lightboxSrc} alt="Listing photo" className="max-h-[88vh] w-auto max-w-full rounded-xl object-contain" />
        </Lightbox>
      ) : null}
    </form>
  );
}
