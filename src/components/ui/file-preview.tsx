"use client";

import { useEffect, useMemo, useState } from "react";
import { X } from "lucide-react";
import { Lightbox } from "@/components/ui/lightbox";
import { cn } from "@/lib/cn";

/** Object URL for a picked file, revoked when the selection changes/unmounts. */
export function useFilePreviewUrl(file: File | null): string | null {
  const url = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => {
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [url]);
  return url;
}

/** Object URLs for multiple picked files (listing photos). */
export function useFilePreviewUrls(files: File[]): string[] {
  const urls = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => {
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [urls]);
  return urls;
}

interface ClearablePreviewProps {
  src: string;
  alt: string;
  onClear: () => void;
  /** Classes for the thumbnail button (size/shape). */
  className?: string;
}

/**
 * Small preview of a picked image with a clear (×) button; clicking the
 * image opens it in a lightbox modal (backdrop/Escape closes).
 */
export function ClearablePreview({ src, alt, onClear, className }: ClearablePreviewProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <span className="relative shrink-0">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={alt}
          title="Preview image"
          className={cn("block cursor-pointer overflow-hidden ring-1 ring-line transition hover:ring-marigold", className)}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt={alt} className="h-full w-full object-cover" />
        </button>
        <button
          type="button"
          aria-label={`Remove ${alt}`}
          title="Remove image"
          onClick={(e) => {
            e.stopPropagation();
            onClear();
          }}
          className="absolute -top-1.5 -right-1.5 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-ink text-white shadow transition hover:bg-rosewood"
        >
          <X className="h-3 w-3" aria-hidden />
        </button>
      </span>
      {open ? (
        <Lightbox label={alt} onClose={() => setOpen(false)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt={alt} className="max-h-[88vh] w-auto max-w-full rounded-xl object-contain" />
        </Lightbox>
      ) : null}
    </>
  );
}
