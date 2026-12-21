"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CompetitionCard } from "@/components/competitions/competition-card";
import { RadarLoader } from "@/components/ui/RadarLoader";
import { getCompetitions, type GetCompetitionsParams } from "@/lib/api";
import { appendUniqueCompetitions } from "@/lib/competition-pages";
import type { Competition } from "@/types/competition";

const RETRY_DELAY_MS = 3000;
const FIRST_ROW_SIZE = 4;

type CompetitionGridPagedProps = {
  initialCompetitions: Competition[];
  featuredIds: string[];
  params: GetCompetitionsParams;
  pageSize: number;
  spendMetric?: "odds" | "entries" | "prize";
};

export function CompetitionGridPaged({
  initialCompetitions,
  featuredIds,
  params,
  pageSize,
  spendMetric,
}: CompetitionGridPagedProps) {
  const [competitions, setCompetitions] = useState(initialCompetitions);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(initialCompetitions.length >= pageSize);
  const [retryCount, setRetryCount] = useState(0);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  const loadingRef = useRef(false);

  const loadNext = useCallback(async () => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    const nextPage = page + 1;

    try {
      const response = await getCompetitions({
        ...params,
        page: nextPage,
        limit: pageSize,
      });
      const next = Array.isArray(response) ? response : [];
      setCompetitions((current) => appendUniqueCompetitions(current, next));
      setPage(nextPage);
      setHasMore(next.length >= pageSize);
    } catch {
      window.setTimeout(() => setRetryCount((count) => count + 1), RETRY_DELAY_MS);
    } finally {
      loadingRef.current = false;
    }
  }, [page, pageSize, params]);

  useEffect(() => {
    const node = loadMoreRef.current;
    if (!node || !hasMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) void loadNext();
      },
      { rootMargin: "600px 0px" },
    );

    observer.observe(node);

    return () => {
      observer.disconnect();
    };
  }, [hasMore, loadNext, retryCount]);

  const featuredSet = new Set(featuredIds);

  return (
    <section className="pb-4 pt-8 md:pb-6 md:pt-10">
      <div className="container">
        {competitions.length > 0 ? (
          <>
            <div className="grid auto-rows-fr grid-cols-2 items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {competitions.map((competition, index) => (
                <div key={competition.id} className="h-full">
                  <CompetitionCard
                    competition={competition}
                    featured={featuredSet.has(competition.id)}
                    variant={competition.isActive === false ? "ended" : "default"}
                    spendMetric={spendMetric}
                    priority={index < FIRST_ROW_SIZE}
                  />
                </div>
              ))}
            </div>

            {hasMore ? (
              <div className="mt-6" aria-hidden="true">
                <div ref={loadMoreRef} className="flex h-14 w-full items-center justify-center">
                  <RadarLoader size="md" />
                </div>
              </div>
            ) : null}
          </>
        ) : (
          <div className="rounded-xl border border-rr-border bg-rr-surface px-4 py-8 text-center text-sm text-rr-muted">
            No competitions available right now.
          </div>
        )}
      </div>
    </section>
  );
}
