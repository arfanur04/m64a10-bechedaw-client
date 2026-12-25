"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "@heroui/react";
import { authClient } from "@/lib/auth-client";
import { useMe } from "@/features/users/hooks";
import { updateProfile } from "@/features/users/api";
import { fileToDataUrl } from "@/features/auth/redirect";
import { profileSchema, type ProfileInput } from "@/features/shared/schemas";
import { Field, inputClass } from "@/components/ui/field";
import { useFilePreviewUrl } from "@/components/ui/file-preview";
import { AppButton } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/states";
import { StatusBadge } from "@/components/ui/status-badge";
import { apiErrorMessage } from "@/lib/errors";

export function ProfileForm({ seller = false }: { seller?: boolean }) {
  const queryClient = useQueryClient();
  const { data: me, isLoading, isError, refetch } = useMe();
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const avatarFilePreview = useFilePreviewUrl(avatarFile);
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

  if (isLoading) return <div className="h-96 animate-pulse rounded-2xl bg-white ring-1 ring-line" />;
  if (isError || !me) return <ErrorState message="Your profile could not be loaded." onRetry={() => void refetch()} />;

  const onSubmit = async (values: ProfileInput) => {
    try {
      if (avatarFile) {
        try {
          const dataUrl = await fileToDataUrl(avatarFile);
          await authClient.updateUser({ image: dataUrl });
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
      if (seller) {
        body.businessName = values.businessName || undefined;
        body.businessDescription = values.businessDescription || undefined;
      }
      await updateProfile(body);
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
        <span className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-ink font-heading text-xl font-bold text-marigold">
          {avatarSrc ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={avatarSrc} alt={me.name} className="h-full w-full object-cover" />
          ) : (
            me.name.slice(0, 1).toUpperCase()
          )}
        </span>
        <Field label="Change photo" htmlFor="profile-avatar" hint="Uploaded to your account photo">
          <input id="profile-avatar" type="file" accept="image/jpeg,image/png,image/webp" className={inputClass} onChange={(e) => setAvatarFile(e.target.files?.[0] ?? null)} />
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
      <Field label="Profile image URL" htmlFor="profile-image-url" error={errors.profileImage?.message} hint="Shown on your listings (https URL)">
        <input id="profile-image-url" type="url" placeholder="https://…" className={inputClass} {...register("profileImage")} />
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
    </form>
  );
}
