"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { AdBanner } from "@/components/ads/ad-banner";
import { AdFrame } from "@/components/ads/ad-frame";
import type { Ad } from "@/lib/ad-rules";
import {
  AD_CLOCK_STEP_MS,
  AD_ROTATE_MS,
  adClock,
  liveAds,
  pickAd,
} from "@/lib/ad-slot";
import { adImageSources, hasSiteLabel } from "@/lib/ad-view";
import { cn } from "@/lib/cn";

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
  const [step, setStep] = useState(0);
  const [paused, setPaused] = useState(false);
  const live = liveAds(ads, nowMs);
  const rotates = roll !== null && live.length > 1;

  useEffect(() => {
    if (!rotates || paused) return;

    const timer = window.setInterval(
      () => setStep((value) => value + 1),
      AD_ROTATE_MS,
    );

    return () => window.clearInterval(timer);
  }, [rotates, paused]);

  if (roll === null && live.length > 1) {
    return <AdSpace ad={live[0]} className={className} />;
  }

  const ad = pickAd(ads, nowMs, roll ?? 0, step);
  if (!ad) return null;

  const next = rotates ? pickAd(ads, nowMs, roll, step + 1) : null;
  const slides = [{ ad, isCurrent: true }];

  if (next && next.id !== ad.id && next.kind === "image") {
    slides.push({ ad: next, isCurrent: false });
  }

  return (
    <div
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") setPaused(true);
      }}
      onPointerLeave={() => setPaused(false)}
      onFocus={(event) => {
        if (event.target.matches(":focus-visible")) setPaused(true);
      }}
      onBlur={() => setPaused(false)}
      className="grid grid-cols-1"
    >
      {slides.map((slide) => (
        <div
          key={slide.ad.id}
          aria-hidden={slide.isCurrent ? undefined : true}
          inert={!slide.isCurrent}
          className={cn("[grid-area:1/1]", !slide.isCurrent && "invisible")}
        >
          <AdBanner ad={slide.ad} className={className} />
        </div>
      ))}
    </div>
  );
}
