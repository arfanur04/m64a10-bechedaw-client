"use client";

import { useState } from "react";
import { toast } from "@heroui/react";
import { fetchApplicationNidUrl } from "@/features/users/api";
import { AppButton } from "@/components/ui/button";
import { apiErrorMessage } from "@/lib/errors";

/** Opens the signed, short-lived URL for an application's NID document. */
export function NidViewButton({ applicationId }: { applicationId: string }) {
  const [busy, setBusy] = useState(false);

  const onView = async () => {
    setBusy(true);
    try {
      const { url } = await fetchApplicationNidUrl(applicationId);
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (e) {
      toast.danger("Could not open NID document", { description: apiErrorMessage(e) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppButton size="sm" variant="secondary" onPress={() => void onView()} isPending={busy} isDisabled={busy}>
      View NID
    </AppButton>
  );
}
