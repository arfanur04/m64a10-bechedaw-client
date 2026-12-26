"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, X } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "@heroui/react";
import { authClient, useSession } from "@/lib/auth-client";
import { useMe } from "@/features/users/hooks";
import { updateProfile, uploadAvatar } from "@/features/users/api";
import { profileSchema, type ProfileInput } from "@/features/shared/schemas";
import { Field, inputClass } from "@/components/ui/field";
import { useFilePreviewUrl } from "@/components/ui/file-preview";
import { Lightbox } from "@/components/ui/lightbox";
import { AppButton } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/states";
import { StatusBadge } from "@/components/ui/status-badge";
import { apiErrorMessage } from "@/lib/errors";

export function ProfileForm({ seller = false }: { seller?: boolean }) {
  const queryClient = useQueryClient();
  const { data: me, isLoading, isError, refetch } = useMe();
  const { isPending: sessionPending } = useSession();
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const avatarFilePreview = useFilePreviewUrl(avatarFile);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [avatarLightbox, setAvatarLightbox] = useState(false);
  // Keep the uncontrolled file input in sync: whenever no file is selected
  // (removed via ×, or cleared after a successful save) empty the input too.
  useEffect(() => {
    if (!avatarFile && avatarInputRef.current) avatarInputRef.current.value = "";
  }, [avatarFile]);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProfileInput>({ resolver: zodResolver(profileSchema) });

  useEffect(() => {
    if (me) {
      reset({
        name: me.name ?? "",
        phone: me.phone ?? "",
        address: me.address ?? "",
        profileImage: me.profileImage ?? "",
        businessName: me.businessName ?? "",
        businessDescription: me.businessDescription ?? "",
      });
    }
  }, [me, reset]);

  if (sessionPending || isLoading)
    return (
      <div className="flex min-h-64 items-center justify-center gap-3 rounded-2xl bg-white ring-1 ring-line" role="status" aria-label="Loading profile">
        <Loader2 className="h-8 w-8 animate-spin text-pine" aria-hidden />
        <span className="text-sm text-ink-soft">Loading profile…</span>
      </div>
    );
  if (isError || !me) return <ErrorState message="Your profile could not be loaded." onRetry={() => void refetch()} />;

  const onSubmit = async (values: ProfileInput) => {
    try {
      // Upload to Cloudinary via the API and store only the short URL —
      // never a base64 data URL (it bloats every JWT -> 431 header errors).
      let uploadedAvatarUrl: string | undefined;
      if (avatarFile) {
        try {
          const updated = await uploadAvatar(avatarFile);
          uploadedAvatarUrl = updated.profileImage;
          if (uploadedAvatarUrl) await authClient.updateUser({ image: uploadedAvatarUrl });
        } catch {
          toast.warning("Photo not updated", { description: "Your other changes will still be saved." });
        }
      }
      const body: ProfileInput = {
        name: values.name,
        phone: values.phone || undefined,
        address: values.address || undefined,
      };
      if (values.profileImage && /^https?:\/\//.test(values.profileImage)) body.profileImage = values.profileImage;
      if (uploadedAvatarUrl) body.profileImage = uploadedAvatarUrl;
      if (seller) {
        body.businessName = values.businessName || undefined;
        body.businessDescription = values.businessDescription || undefined;
      }
      await updateProfile(body);
      // The photo is saved — drop the picked file so the input clears and
      // the preview switches back to the stored profile image. On upload
      // failure the selection stays, so the user can retry.
      if (uploadedAvatarUrl) setAvatarFile(null);
      toast.success("Profile saved");
      queryClient.invalidateQueries({ queryKey: ["users", "me"] });
    } catch (e) {
      toast.danger("Could not save profile", { description: apiErrorMessage(e) });
    }
  };

  const avatarSrc = avatarFilePreview ?? me?.profileImage ?? me?.image;

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 rounded-2xl bg-white p-6 ring-1 ring-line" noValidate>
      <div className="flex flex-wrap items-center gap-4">
        <span className="relative shrink-0">
          {avatarSrc ? (
            <button
              type="button"
              onClick={() => setAvatarLightbox(true)}
              aria-label="Preview profile photo"
              title="Preview image"
              className="block h-16 w-16 cursor-pointer overflow-hidden rounded-full ring-1 ring-line transition hover:ring-marigold"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={avatarSrc} alt={me.name} className="h-full w-full object-cover" />
            </button>
          ) : (
            <span className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-ink font-heading text-xl font-bold text-marigold">
              {me.name.slice(0, 1).toUpperCase()}
            </span>
          )}
          {avatarFilePreview ? (
            <button
              type="button"
              aria-label="Remove selected photo"
              title="Remove image"
              onClick={() => setAvatarFile(null)}
              className="absolute -top-1.5 -right-1.5 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-ink text-white shadow transition hover:bg-rosewood"
            >
              <X className="h-3 w-3" aria-hidden />
            </button>
          ) : null}
        </span>
        <Field label="Change photo" htmlFor="profile-avatar" hint="Uploaded to your account photo">
          <input
            id="profile-avatar"
            ref={avatarInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className={inputClass}
            onChange={(e) => setAvatarFile(e.target.files?.[0] ?? null)}
          />
        </Field>
        <span className="ml-auto flex gap-2">
          <StatusBadge value={me.role} label={me.role} />
          {seller ? <StatusBadge value={me.sellerStatus} label={`Seller: ${me.sellerStatus}`} /> : null}
        </span>
      </div>

      <Field label="Name" htmlFor="profile-name" error={errors.name?.message}>
        <input id="profile-name" autoComplete="name" className={inputClass} {...register("name")} />
      </Field>
      <Field label="Email" htmlFor="profile-email" hint="Your sign-in email (managed by Better Auth)">
        <input id="profile-email" type="email" value={me.email} readOnly disabled className={inputClass} />
      </Field>
      <Field label="Phone" htmlFor="profile-phone" error={errors.phone?.message}>
        <input id="profile-phone" autoComplete="tel" placeholder="01712-000000" className={inputClass} {...register("phone")} />
      </Field>
      <Field label="Address" htmlFor="profile-address" error={errors.address?.message}>
        <input id="profile-address" autoComplete="street-address" placeholder="Rangpur, Bangladesh" className={inputClass} {...register("address")} />
      </Field>
      {seller ? (
        <>
          <Field label="Business name" htmlFor="profile-business" error={errors.businessName?.message}>
            <input id="profile-business" placeholder="Arif Gadgets" className={inputClass} {...register("businessName")} />
          </Field>
          <Field label="Business description" htmlFor="profile-business-desc" error={errors.businessDescription?.message}>
            <textarea id="profile-business-desc" rows={3} placeholder="Checked used phones" className={inputClass} {...register("businessDescription")} />
          </Field>
        </>
      ) : null}
      <AppButton type="submit" isPending={isSubmitting} isDisabled={isSubmitting}>
        Save changes
      </AppButton>
      {avatarLightbox && avatarSrc ? (
        <Lightbox label="Profile photo" onClose={() => setAvatarLightbox(false)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={avatarSrc} alt="Profile photo" className="max-h-[88vh] w-auto max-w-full rounded-xl object-contain" />
        </Lightbox>
      ) : null}
    </form>
  );
}
