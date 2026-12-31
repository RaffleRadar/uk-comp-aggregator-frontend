"use client";

import { useSyncExternalStore } from "react";
import { AdBanner } from "@/components/ads/ad-banner";
import { AdFrame } from "@/components/ads/ad-frame";
import type { Ad } from "@/lib/ad-rules";
import { AD_CLOCK_STEP_MS, adClock, liveAds, pickAd } from "@/lib/ad-slot";
import { adImageSources, hasSiteLabel } from "@/lib/ad-view";

let pageRoll: number | null = null;

function subscribeToClock(onTick: () => void) {
  const timer = window.setInterval(onTick, AD_CLOCK_STEP_MS / 4);
  return () => window.clearInterval(timer);
}

function readClock() {
  return adClock(Date.now());
}

function subscribeToPageRoll() {
  return () => {};
}

function readPageRoll() {
  if (pageRoll === null) pageRoll = Math.random();
  return pageRoll;
}

function AdSpace({ ad, className }: { ad: Ad; className?: string }) {
  if (ad.kind === "code") return null;

  const { desktop, mobile } = adImageSources(ad);

  return (
    <AdFrame hasLabel={hasSiteLabel(ad)} className={className}>
      <div
        aria-hidden="true"
        className="w-full md:hidden"
        style={{ aspectRatio: `${mobile.width} / ${mobile.height}` }}
      />
      <div
        aria-hidden="true"
        className="hidden w-full md:block"
        style={{ aspectRatio: `${desktop.width} / ${desktop.height}` }}
      />
    </AdFrame>
  );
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
  const roll = useSyncExternalStore(
    subscribeToPageRoll,
    readPageRoll,
    () => null,
  );
  const live = liveAds(ads, nowMs);

  if (roll === null && live.length > 1) {
    return <AdSpace ad={live[0]} className={className} />;
  }

  const ad = pickAd(ads, nowMs, roll ?? 0);

  return ad ? <AdBanner key={ad.id} ad={ad} className={className} /> : null;
}
