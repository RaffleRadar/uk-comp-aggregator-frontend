"use client";

import { usePathname } from "next/navigation";
import { AdSlot } from "@/components/ads/ad-slot";
import type { Ad } from "@/lib/ad-rules";
import { topAdSlot } from "@/lib/ad-slot";
import { cn } from "@/lib/cn";

export function AdTopSlot({
  ads,
  renderedAt,
}: {
  ads: Ad[];
  renderedAt: number;
}) {
  const slot = topAdSlot(usePathname() ?? "/");

  if (slot === "none" || ads.length === 0) return null;

  return (
    <div className={cn("bg-rr-surface", slot === "mobile" && "md:hidden")}>
      <div className="container">
        <AdSlot
          ads={ads}
          renderedAt={renderedAt}
          className={cn(
            "pb-3 pt-1 md:py-3",
            slot === "content" && "mx-auto max-w-[1100px]",
          )}
        />
      </div>
    </div>
  );
}
