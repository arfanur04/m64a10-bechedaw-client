"use client";

import { useEffect, useState } from "react";
import { toast } from "@heroui/react";
import { fetchApplicationNidUrl } from "@/features/users/api";
import { AppButton } from "@/components/ui/button";
import { apiErrorMessage } from "@/lib/errors";

/**
 * Avatar-style thumbnail of an application's NID document. Fetches a signed
 * URL on mount; clicking the image opens the full document. If the image
 * cannot render (e.g. a PDF) or the fetch fails, falls back to a button.
 */
export function NidThumbnail({ applicationId, name }: { applicationId: string; name?: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    fetchApplicationNidUrl(applicationId)
      .then((d) => {
        if (alive) setUrl(d.url);
      })
      .catch(() => {
        if (alive) setFailed(true);
      });
    return () => {
      alive = false;
    };
  }, [applicationId]);

  const open = async () => {
    setBusy(true);
    try {
      const { url: fresh } = await fetchApplicationNidUrl(applicationId);
      window.open(fresh, "_blank", "noopener,noreferrer");
    } catch (e) {
      toast.danger("Could not open NID document", { description: apiErrorMessage(e) });
    } finally {
      setBusy(false);
    }
  };

  if (failed) {
    return (
      <AppButton size="sm" variant="secondary" onPress={() => void open()} isPending={busy} isDisabled={busy}>
        View NID
      </AppButton>
    );
  }
  if (!url) {
    return <span className="block h-11 w-11 animate-pulse rounded-full bg-paper ring-1 ring-line" aria-hidden />;
  }
  return (
    <button
      type="button"
      onClick={() => void open()}
      disabled={busy}
      aria-label="View NID document"
      title="View NID document"
      className="block h-11 w-11 shrink-0 cursor-pointer overflow-hidden rounded-full ring-1 ring-line transition hover:ring-marigold"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt={name ? `NID document for ${name}` : "NID document"} className="h-full w-full object-cover" onError={() => setFailed(true)} />
    </button>
  );
}
