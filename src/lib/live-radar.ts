import { apiFetch } from "@/lib/api";

const LIVE_RADAR_TTL = 60;

export type LiveRadarItem = {
  kind: "added" | "ended";
  slug: string;
  prize: string;
  imageUrl: string | null;
  operatorName: string;
  at: string;
};

export type LiveRadar = {
  generatedAt: string;
  items: LiveRadarItem[];
};

export async function getLiveRadar(): Promise<LiveRadar | null> {
  try {
    return await apiFetch<LiveRadar>("/competitions/live-radar", {
      revalidate: LIVE_RADAR_TTL,
    });
  } catch {
    return null;
  }
}

export function timeAgo(
  at: string,
  nowMs: number,
): { short: string; long: string } {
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
