"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "@heroui/react";
import { createSellerApplication } from "@/features/users/api";
import { useMySellerApplications } from "@/features/users/hooks";
import { sellerApplicationSchema, type SellerApplicationInput } from "@/features/shared/schemas";
import { Field, inputClass } from "@/components/ui/field";
import { AppButton } from "@/components/ui/button";
import { CancelApplicationButton } from "@/components/dashboard/cancel-application";
import { NidThumbnail } from "@/components/dashboard/nid-thumbnail";
import { useFilePreviewUrl } from "@/components/ui/file-preview";
import { FileText } from "lucide-react";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatDate } from "@/lib/format";

export function SellerApplicationForm({ onSubmitted }: { onSubmitted?: () => void }) {
  const queryClient = useQueryClient();
  const { data: applications } = useMySellerApplications();
  const [nid, setNid] = useState<File | null>(null);
  const nidPreview = useFilePreviewUrl(nid && nid.type.startsWith("image/") ? nid : null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<SellerApplicationInput>({ resolver: zodResolver(sellerApplicationSchema) });

  const onSubmit = async (values: SellerApplicationInput) => {
    const formData = new FormData();
    formData.set("businessName", values.businessName);
    if (values.businessDescription) formData.set("businessDescription", values.businessDescription);
    if (nid) formData.set("nid", nid);
    try {
      await createSellerApplication(formData);
      toast.success("Application submitted", { description: "An admin will review it. Your status shows below." });
      reset();
      setNid(null);
      queryClient.invalidateQueries({ queryKey: ["seller-applications", "me"] });
      queryClient.invalidateQueries({ queryKey: ["users", "me"] });
      onSubmitted?.();
    } catch (e) {
      toast.danger("Could not submit application", { description: e instanceof Error ? e.message : undefined });
    }
  };

  const pending = applications?.some((a) => a.status === "pending");

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 rounded-2xl bg-white p-6 ring-1 ring-line" noValidate>
        <Field label="Business name" htmlFor="biz-name" error={errors.businessName?.message}>
          <input id="biz-name" placeholder="Your shop name" className={inputClass} {...register("businessName")} />
        </Field>
        <Field label="Description" htmlFor="biz-desc" error={errors.businessDescription?.message}>
          <textarea id="biz-desc" rows={4} placeholder="What do you sell?" className={inputClass} {...register("businessDescription")} />
        </Field>
        <Field label="NID or document" htmlFor="biz-nid" hint="Optional image or PDF — kept private, admins only">
          <div className="flex items-center gap-3">
            <input id="biz-nid" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className={`${inputClass} min-w-0 flex-1`} onChange={(e) => setNid(e.target.files?.[0] ?? null)} />
            {nidPreview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={nidPreview} alt="Selected NID document" className="h-12 w-12 shrink-0 rounded-lg object-cover ring-1 ring-line" />
            ) : nid ? (
              <span className="inline-flex max-w-[180px] shrink-0 items-center gap-1.5 rounded-lg bg-paper px-2.5 py-2 text-xs font-medium ring-1 ring-line">
                <FileText className="h-4 w-4 shrink-0 text-pine" aria-hidden />
                <span className="truncate">{nid.name}</span>
              </span>
            ) : null}
          </div>
        </Field>
        <AppButton type="submit" className="w-full" isPending={isSubmitting} isDisabled={isSubmitting || pending}>
          {pending ? "Application pending review" : "Submit application"}
        </AppButton>
      </form>

      {applications && applications.length > 0 ? (
        <section aria-label="Your applications" className="rounded-2xl bg-white p-6 ring-1 ring-line">
          <h2 className="mb-3 font-heading text-lg font-semibold">Your applications</h2>
          <ul className="divide-y divide-line">
            {applications.map((a) => (
              <li key={a._id} className="flex flex-wrap items-center gap-2 py-3">
                <span className="font-medium">{a.businessName}</span>
                <StatusBadge value={a.status} />
                {a.status === "pending" ? <CancelApplicationButton applicationId={a._id} businessName={a.businessName} /> : null}
                {a.hasNidDocument ? <NidThumbnail applicationId={a._id} name={a.businessName} /> : null}
                <span className="ml-auto text-sm text-ink-soft">{formatDate(a.createdAt)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-sm text-ink-soft">Status shows here after you apply: pending, approved or rejected.</p>
        </section>
      ) : null}
    </div>
  );
}
