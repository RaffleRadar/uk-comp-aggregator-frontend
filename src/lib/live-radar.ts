import { apiFetch } from "@/lib/api";

const LIVE_RADAR_TTL = 60;
const LIVE_RADAR_KINDS = ["added", "ending", "ended", "selling"] as const;

export type LiveRadarKind = (typeof LIVE_RADAR_KINDS)[number];

export type LiveRadarItem = {
  kind: LiveRadarKind;
  slug: string;
  prize: string;
  imageUrl: string | null;
  operatorName: string;
  at: string;
  sold?: number;
};

export type LiveRadar = {
  generatedAt: string;
  items: LiveRadarItem[];
};

type SideText = { short: string; long: string };

export async function getLiveRadar(): Promise<LiveRadar | null> {
  try {
    const radar = await apiFetch<LiveRadar>(
      `/competitions/live-radar?kinds=${LIVE_RADAR_KINDS.join(",")}`,
      { revalidate: LIVE_RADAR_TTL },
    );

    return {
      generatedAt: radar.generatedAt,
      items: (radar.items ?? []).filter((item) =>
        LIVE_RADAR_KINDS.includes(item.kind),
      ),
    };
  } catch {
    return null;
  }
}

export function isOnRadar(item: LiveRadarItem, nowMs: number): boolean {
  return item.kind !== "ending" || new Date(item.at).getTime() > nowMs;
}

export function sideText(item: LiveRadarItem, nowMs: number): SideText {
  if (item.kind === "ending") {
    return timeLeft(item.at, nowMs);
  }

  if (item.kind === "selling") {
    return ticketsSold(item.sold);
  }

  return timeAgo(item.at, nowMs);
}

export function timeLeft(at: string, nowMs: number): SideText {
  const minutes = Math.ceil((new Date(at).getTime() - nowMs) / 60000);

  if (!Number.isFinite(minutes) || minutes < 1) {
    return { short: "ending now", long: "ending now" };
  }

  if (minutes < 60) {
    return {
      short: `${minutes}m left`,
      long: `ends in ${minutes} ${minutes === 1 ? "min" : "mins"}`,
    };
  }

  const hours = Math.floor(minutes / 60);

  return {
    short: `${hours}h left`,
    long: `ends in ${hours} ${hours === 1 ? "hr" : "hrs"}`,
  };
}

export function ticketsSold(sold: number | undefined): SideText {
  if (typeof sold !== "number" || !Number.isFinite(sold) || sold < 1) {
    return { short: "", long: "" };
  }

  const count = sold.toLocaleString("en-GB");

  return { short: `${count} sold`, long: `${count} sold in the last hour` };
}

export function timeAgo(at: string, nowMs: number): SideText {
  const minutes = Math.floor((nowMs - new Date(at).getTime()) / 60000);

  if (!Number.isFinite(minutes) || minutes < 1) {
    return { short: "just now", long: "just now" };
  }

  if (minutes < 60) {
    return {
      short: `${minutes}m ago`,
      long: `${minutes} ${minutes === 1 ? "min" : "mins"} ago`,
    };
  }

  const hours = Math.floor(minutes / 60);

  if (hours < 24) {
    return {
      short: `${hours}h ago`,
      long: `${hours} ${hours === 1 ? "hr" : "hrs"} ago`,
    };
  }

  const days = Math.floor(hours / 24);

  return {
    short: `${days}d ago`,
    long: `${days} ${days === 1 ? "day" : "days"} ago`,
  };
}
