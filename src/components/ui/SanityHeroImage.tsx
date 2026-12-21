"use client";

import Image, { type ImageLoaderProps } from "next/image";

const MAX_WIDTH = 1400;

function sanityHeroLoader({ src, width, quality }: ImageLoaderProps): string {
  const url = new URL(src);
  const targetWidth = Math.min(width, MAX_WIDTH);
  const sourceWidth = Number(url.searchParams.get("w"));
  const sourceHeight = Number(url.searchParams.get("h"));

  url.searchParams.set("w", String(targetWidth));

  if (sourceWidth > 0 && sourceHeight > 0) {
    url.searchParams.set(
      "h",
      String(Math.round((targetWidth * sourceHeight) / sourceWidth)),
    );
  }

  url.searchParams.set("q", String(quality ?? 75));

  return url.toString();
}

export function SanityHeroImage({ src, alt }: { src: string; alt: string }) {
  return (
    <Image
      src={src}
      alt={alt}
      loader={sanityHeroLoader}
      fill
      sizes="(max-width: 1024px) 100vw, 1100px"
      className="object-cover"
      preload
      fetchPriority="high"
    />
  );
}
