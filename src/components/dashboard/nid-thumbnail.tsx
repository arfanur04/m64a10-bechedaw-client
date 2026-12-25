"use client";

import { useEffect, useState } from "react";
import { toast } from "@heroui/react";
import { Lightbox } from "@/components/ui/lightbox";
import { fetchApplicationNidUrl } from "@/features/users/api";
import { AppButton } from "@/components/ui/button";
import { apiErrorMessage } from "@/lib/errors";

/**
 * Avatar-style thumbnail of an application's NID document. Fetches a signed
 * URL on mount; clicking the image opens a lightbox preview (no download /
 * new tab). Clicking the backdrop or pressing Escape closes it. If the image
 * cannot render (e.g. a PDF) or the fetch fails, falls back to a button that
 * opens the same preview.
 */
export function NidThumbnail({ applicationId, name }: { applicationId: string; name?: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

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

  const openPreview = async () => {
    setBusy(true);
    try {
      const { url: fresh } = await fetchApplicationNidUrl(applicationId);
      setPreviewUrl(fresh);
    } catch (e) {
      toast.danger("Could not open NID document", { description: apiErrorMessage(e) });
    } finally {
      setBusy(false);
    }
  };

  const isPdf = previewUrl ? /\.pdf($|\?)/i.test(previewUrl) : false;

  return (
    <>
      {failed ? (
        <AppButton size="sm" variant="secondary" onPress={() => void openPreview()} isPending={busy} isDisabled={busy}>
          View NID
        </AppButton>
      ) : !url ? (
        <span className="block h-11 w-11 animate-pulse rounded-full bg-paper ring-1 ring-line" aria-hidden />
      ) : (
        <button
          type="button"
          onClick={() => void openPreview()}
          disabled={busy}
          aria-label="View NID document"
          title="View NID document"
          className="block h-11 w-11 shrink-0 cursor-pointer overflow-hidden rounded-full ring-1 ring-line transition hover:ring-marigold"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt={name ? `NID document for ${name}` : "NID document"} className="h-full w-full object-cover" onError={() => setFailed(true)} />
        </button>
      )}
      {previewUrl ? (
        <Lightbox label="NID document" onClose={() => setPreviewUrl(null)}>
          {isPdf ? (
            <iframe src={previewUrl} title="NID document" className="h-[85vh] w-[min(900px,92vw)] rounded-xl bg-white" />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={previewUrl} alt="NID document" className="max-h-[88vh] w-auto max-w-full rounded-xl object-contain" />
          )}
        </Lightbox>
      ) : null}
    </>
  );
}
