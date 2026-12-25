"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "@heroui/react";
import Image from "next/image";
import { useCategories } from "@/features/categories/hooks";
import { createListing, updateListing } from "@/features/listings/api";
import { listingSchema, CONDITIONS, type ListingInput } from "@/features/listings/schemas";
import type { Listing } from "@/features/shared/types";
import { listingCategoryId } from "@/features/shared/types";
import { Field, inputClass } from "@/components/ui/field";
import { AppButton } from "@/components/ui/button";
import { apiErrorMessage } from "@/lib/errors";
import { needsUnoptimized } from "@/lib/image-utils";
import { ClearablePreview, useFilePreviewUrls } from "@/components/ui/file-preview";

interface ListingFormProps {
  listing?: Listing;
}

export function ListingForm({ listing }: ListingFormProps) {
  const router = useRouter();
  const { data: categories, isLoading: catsLoading } = useCategories();
  const [files, setFiles] = useState<File[]>([]);
  const filePreviews = useFilePreviewUrls(files);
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
    files.forEach((f) => formData.append("images", f));
    try {
      if (isEdit && listing) {
        await updateListing(listing._id, formData);
        toast.success("Listing updated");
      } else {
        await createListing(formData);
        toast.success("Listing sent for approval", { description: "An admin approves it before buyers can see it." });
      }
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
      <div className="grid gap-4 sm:grid-cols-2">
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
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Price in ৳" htmlFor="listing-price" error={errors.price?.message}>
          <input id="listing-price" type="number" min={0} step="any" inputMode="decimal" placeholder="0" className={inputClass} {...register("price", { valueAsNumber: true })} />
        </Field>
        <Field label="Location" htmlFor="listing-location" error={errors.location?.message}>
          <input id="listing-location" placeholder="Area, district" className={inputClass} {...register("location")} />
        </Field>
      </div>
      <Field label="Images" htmlFor="listing-images" hint="Up to 5 photos (jpeg, png, webp) — uploaded to the marketplace API">
        <input
          id="listing-images"
          ref={imagesInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className={inputClass}
          onChange={(e) => {
            const picked = Array.from(e.target.files ?? []);
            if (picked.length > 5) toast.warning("Only the first 5 images will be used");
            setFiles(picked.slice(0, 5));
          }}
        />
      </Field>
      {filePreviews.length ? (
        <div>
          <p className="mb-2 text-sm font-semibold">Selected photos</p>
          <div className="flex flex-wrap gap-2">
            {filePreviews.map((src, i) => (
              <ClearablePreview
                key={i}
                src={src}
                alt={files[i]?.name ?? "Selected photo"}
                className="h-20 w-24 rounded-xl"
                onClear={() => {
                  setFiles((prev) => prev.filter((_, idx) => idx !== i));
                  if (imagesInputRef.current) imagesInputRef.current.value = "";
                }}
              />
            ))}
          </div>
        </div>
      ) : null}
      {isEdit && listing?.images?.length ? (
        <div>
          <p className="mb-2 text-sm font-semibold">Current photos</p>
          <div className="flex flex-wrap gap-2">
            {listing.images.map((src, i) => (
              <span key={i} className="relative h-20 w-24 overflow-hidden rounded-xl ring-1 ring-line">
                <Image src={src} alt="" fill unoptimized={needsUnoptimized(src)} sizes="96px" className="object-cover" />
              </span>
            ))}
          </div>
          {files.length ? <p className="mt-2 text-sm text-ink-soft">New photos you picked will be added in front of these.</p> : null}
        </div>
      ) : null}
      <AppButton type="submit" isPending={isSubmitting} isDisabled={isSubmitting}>
        {isEdit ? "Save changes" : "Send for approval"}
      </AppButton>
      <p className="text-sm text-ink-soft">An admin approves it before buyers can see it. Items with confirmed orders keep their price.</p>
    </form>
  );
}
