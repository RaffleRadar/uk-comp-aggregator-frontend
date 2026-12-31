import { isAdLive, type Ad } from "./ad-rules";

export const AD_CLOCK_STEP_MS = 60_000;
export const AD_PAGE_HORIZON_MS = 2 * 60 * 60 * 1000;
export const AD_ROTATE_MS = 8000;

export type AdTopSlot = "none" | "mobile" | "wide" | "content";

const PAGES_WITHOUT_ADS = ["/newsletter", "/saved-searches"];
const PAGES_WITH_AD_IN_PAGE = ["/", "/competitions"];
const WIDE_PAGES = ["/competitions", "/recent-draws"];

function normalise(pathname: string): string {
  const path = pathname.split(/[?#]/)[0].replace(/\/+$/, "");
  return path === "" ? "/" : path;
}

function isUnder(path: string, section: string): boolean {
  return path === section || path.startsWith(`${section}/`);
}

export function topAdSlot(pathname: string): AdTopSlot {
  const path = normalise(pathname);
  if (PAGES_WITHOUT_ADS.some((section) => isUnder(path, section))) {
    return "none";
  }
  if (PAGES_WITH_AD_IN_PAGE.includes(path)) return "mobile";
  return WIDE_PAGES.some((section) => isUnder(path, section))
    ? "wide"
    : "content";
}

export function adClock(nowMs: number): number {
  return Math.floor(nowMs / AD_CLOCK_STEP_MS) * AD_CLOCK_STEP_MS;
}

export function adsForPage(ads: readonly Ad[], renderedAtMs: number): Ad[] {
  const horizonMs = renderedAtMs + AD_PAGE_HORIZON_MS;
  return ads
    .filter(
      (ad) =>
        isAdLive({ ...ad, startsAt: null }, renderedAtMs) &&
        isAdLive({ ...ad, endsAt: null }, horizonMs),
    )
    .map((ad) => ({ ...ad, name: "" }));
}

export function liveAds(ads: readonly Ad[], nowMs: number): Ad[] {
  return ads.filter((ad) => isAdLive(ad, nowMs));
}

export function pickAd(
  ads: readonly Ad[],
  nowMs: number,
  roll = 0,
  step = 0,
): Ad | null {
  const live = liveAds(ads, nowMs);
  if (live.length === 0) return null;
  const first = Math.min(
    Math.max(Math.floor(roll * live.length), 0),
    live.length - 1,
  );
  return live[(first + step) % live.length];
}
