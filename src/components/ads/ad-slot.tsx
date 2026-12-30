"use client";

import { useSyncExternalStore } from "react";
import { AdBanner } from "@/components/ads/ad-banner";
import type { Ad } from "@/lib/ad-rules";
import { AD_CLOCK_STEP_MS, adClock, pickAd } from "@/lib/ad-slot";

function subscribeToClock(onTick: () => void) {
  const timer = window.setInterval(onTick, AD_CLOCK_STEP_MS / 4);
  return () => window.clearInterval(timer);
}

function readClock() {
  return adClock(Date.now());
}

export function AdSlot({
  ads,
  renderedAt,
  className,
}: {
  ads: Ad[];
  renderedAt: number;
  className?: string;
}) {
  const nowMs = useSyncExternalStore(
    subscribeToClock,
    readClock,
    () => renderedAt,
  );
  const ad = pickAd(ads, nowMs);

  return ad ? <AdBanner key={ad.id} ad={ad} className={className} /> : null;
}
