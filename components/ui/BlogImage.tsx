"use client";

import { useState } from "react";
import { ImageOff } from "lucide-react";
import clsx from "clsx";

type BlogImageProps = {
  src: string;
  alt: string;
  className?: string;
  imageClassName?: string;
  caption?: string;
  priority?: boolean;
  fill?: boolean;
  sizes?: string;
};

function isImageUrl(value: string): boolean {
  if (!value || /[\s\\\u0000-\u001f\u007f]/.test(value)) return false;
  if (value.startsWith("/") && !value.startsWith("//")) {
    return !value.split(/[/?#]/).some((part) => part === "." || part === "..");
  }
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}

/** Article images can have unknown dimensions and come from any HTTPS source. */
export default function BlogImage({
  src,
  alt,
  className,
  imageClassName,
  caption,
  priority = false,
  fill = false,
  sizes,
}: BlogImageProps) {
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const safeSource = src.trim();
  const unavailable = !isImageUrl(safeSource) || failedSource === safeSource;

  return (
    <span className={clsx("block min-w-0", fill && "absolute inset-0", className)}>
      {unavailable ? (
        <span
          role="img"
          aria-label={alt ? `Image unavailable: ${alt}` : "Image unavailable"}
          className={clsx(
            "flex min-h-32 flex-col items-center justify-center gap-2 rounded-xl bg-navy/5 p-5 text-center text-sm text-navy/55",
            fill && "h-full w-full rounded-none",
          )}
        >
          <ImageOff size={22} aria-hidden="true" />
          <span>{alt || "Image unavailable"}</span>
          {alt && <span className="text-xs">Image unavailable</span>}
        </span>
      ) : (
        // Native sizing preserves diagrams and external images whose dimensions
        // are unknown. Uploaded images are already resized and served by R2.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={safeSource}
          alt={alt}
          sizes={sizes}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : undefined}
          decoding="async"
          onError={() => setFailedSource(safeSource)}
          className={clsx(
            "block max-w-full",
            fill ? "h-full w-full object-cover" : "mx-auto h-auto",
            imageClassName,
          )}
        />
      )}
      {caption && (
        <span className="mt-2 block text-center text-sm leading-relaxed text-navy/55">
          {caption}
        </span>
      )}
    </span>
  );
}
