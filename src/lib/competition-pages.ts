import type { Competition } from "@/types/competition";

export function appendUniqueCompetitions(
  current: Competition[],
  next: Competition[],
): Competition[] {
  const seen = new Set(current.map((competition) => competition.id));
  const added = next.filter((competition) => {
    if (seen.has(competition.id)) return false;
    seen.add(competition.id);
    return true;
  });

  return added.length > 0 ? [...current, ...added] : current;
}
