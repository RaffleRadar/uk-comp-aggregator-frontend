import { seasonalLabels } from "@/lib/category-labels";

export const ACTIVE_SEASONAL_FILTERS: readonly string[] = [];

function normalise(value?: string | null): string {
  return value?.trim().toLowerCase() ?? "";
}

function isSeasonalKey(key: string): boolean {
  return Object.prototype.hasOwnProperty.call(seasonalLabels, key);
}

export function isSeasonalFilterActive(value?: string | null): boolean {
  const key = normalise(value);
  return isSeasonalKey(key) && ACTIVE_SEASONAL_FILTERS.includes(key);
}

export function isSeasonalFilterHidden(value?: string | null): boolean {
  const key = normalise(value);
  return isSeasonalKey(key) && !ACTIVE_SEASONAL_FILTERS.includes(key);
}

export function activeSeasonalFilter(
  value?: string | null,
): string | undefined {
  return isSeasonalFilterActive(value) ? normalise(value) : undefined;
}

export function withActiveSeasonalFilter<T extends { seasonal?: string }>(
  params: T,
): T {
  return { ...params, seasonal: activeSeasonalFilter(params.seasonal) };
}
