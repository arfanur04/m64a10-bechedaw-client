"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "@heroui/react";
import { cancelSellerApplication } from "@/features/users/api";
import { useMySellerApplications } from "@/features/users/hooks";
import { AppButton } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { apiErrorMessage } from "@/lib/errors";

/** Cancel button for one pending application (with confirmation). */
export function CancelApplicationButton({ applicationId, businessName }: { applicationId: string; businessName: string }) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["seller-applications", "me"] });
    queryClient.invalidateQueries({ queryKey: ["users", "me"] });
    router.refresh();
  };

  const cancelMutation = useMutation({
    mutationFn: () => cancelSellerApplication(applicationId),
    onSuccess: () => {
      toast.success("Application cancelled");
      refresh();
    },
    onError: (e) => {
      toast.danger("Could not cancel application", { description: apiErrorMessage(e) });
      // Status may have changed server-side (e.g. admin already decided) — re-read it.
      refresh();
    },
  });

  return (
    <>
      <AppButton size="sm" variant="danger" onPress={() => setOpen(true)}>
        Cancel application
      </AppButton>
      <ConfirmDialog
        isOpen={open}
        title="Cancel this application?"
        description={`${businessName} will be withdrawn and you will be a buyer again. You can apply to sell later.`}
        confirmLabel="Cancel application"
        danger
        isPending={cancelMutation.isPending}
        onClose={() => setOpen(false)}
        onConfirm={() => {
          cancelMutation.mutate();
          setOpen(false);
        }}
      />
    </>
  );
}

/** Self-fetching variant used on the seller pending screen (Sell registrants). */
export function PendingApplicationCancel() {
  const { data: applications } = useMySellerApplications();
  const pending = applications?.find((a) => a.status === "pending");
  if (!pending) return null;
  return <CancelApplicationButton applicationId={pending._id} businessName={pending.businessName} />;
}
