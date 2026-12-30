import { IconArrowLeft, IconX } from "@tabler/icons-react";
import Link from "next/link";
import { CompetitionGridPaged } from "@/components/competitions/competition-grid-paged";
import { getCompetitions } from "@/lib/api";
import type { GetCompetitionsParams } from "@/lib/api";
import { cn } from "@/lib/cn";
import {
  getCategoryGroupLabel,
  getCategoryLabel,
  getSeasonalLabel,
} from "@/lib/category-labels";
import { getCompetitionSortPresentation } from "@/lib/competition-sort";
import type { Competition } from "@/types/competition";

export type CompetitionResultsHeadingParams = {
  category?: string;
  closing?: string;
  search?: string;
  sortBy?: string;
  sortOrder?: string;
  operator?: string;
  minPrizeValue?: string;
  freeOnly?: string;
  seasonal?: string;
  instantPrizes?: string;
  excludeInstant?: string;
  excludeFree?: string;
  excludeSoldOut?: string;
  excludeGames?: string;
  section?: string;
  spend?: string;
};

const sectionBaseTitles: Record<string, string> = {
  "most-undersold": "Most Undersold",
  "top-opportunities": "Top Picks",
  "free-competitions": "Free Competitions",
  "top-prizes": "Top Prizes",
  "selling-fast": "Selling Fast",
  "ending-today": "Ending Today",
  "recent-draws": "Recent Draws",
};

const sectionDefaultSorts: Record<
  string,
  { sortBy: string; sortOrder: "asc" | "desc" }
> = {
  "most-undersold": { sortBy: "undersoldCascade", sortOrder: "asc" },
  "top-opportunities": { sortBy: "opportunityScore", sortOrder: "desc" },
  "free-competitions": { sortBy: "createdAt", sortOrder: "desc" },
  "top-prizes": { sortBy: "prizeValue", sortOrder: "desc" },
  "selling-fast": { sortBy: "percentSold", sortOrder: "desc" },
  "ending-today": { sortBy: "endsAt", sortOrder: "asc" },
  "recent-draws": { sortBy: "bestValue", sortOrder: "desc" },
};

const closingLabelMap: Record<string, string> = {
  today: "Ending Today",
  "3days": "Ending Within 3 Days",
  "5days": "Ending Within 5 Days",
};

function joinTitleLabels(values: string[]) {
  if (values.length === 0) return null;
  if (values.length === 1) return values[0];
  if (values.length === 2) return `${values[0]} & ${values[1]}`;
  return `${values.slice(0, -1).join(", ")} & ${values[values.length - 1]}`;
}

function getCategoryTitleLabel(category?: string) {
  if (!category) return null;
  const groupLabel = getCategoryGroupLabel(category);
  if (groupLabel !== null) {
    return groupLabel;
  }
  const values = category
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  return joinTitleLabels(values.map((value) => getCategoryLabel(value)));
}

function formatOperatorLabel(slug: string) {
  return slug
    .split(/[-_]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export async function resolveCompetitionOperatorLabel(
  params: CompetitionResultsHeadingParams,
) {
  const operatorSlug = params.operator?.trim() || undefined;
  const instantOnly = params.instantPrizes === "true";
  const includesGamesCategory =
    instantOnly ||
    (params.category
      ?.split(",")
      .some((value) => value.trim().toLowerCase() === "games") ?? false);
  const spendParam = params.spend?.trim() || undefined;
  const spendNum = spendParam
    ? (() => {
        const n = Number(spendParam);
        return Number.isFinite(n) && n > 0 ? n : undefined;
      })()
    : undefined;

  if (!operatorSlug) {
    return null;
  }

  const fallbackLabel = formatOperatorLabel(operatorSlug);

  try {
    const matchesResponse = await getCompetitions({
      category: params.category,
      closing: params.closing,
      search: params.search,
      operator: operatorSlug,
      sortBy: params.sortBy,
      sortOrder: params.sortOrder,
      minPrizeValue: params.minPrizeValue
        ? Number(params.minPrizeValue)
        : undefined,
      freeOnly: params.freeOnly === "true",
      seasonal: params.seasonal,
      instantPrizes: instantOnly || undefined,
      excludeInstant: !instantOnly && params.excludeInstant === "true",
      excludeFree: params.excludeFree === "true",
      excludeSoldOut: params.excludeSoldOut === "true",
      excludeGames: !includesGamesCategory,
      spend: spendNum,
      limit: 1,
    });
    const matches = Array.isArray(matchesResponse) ? matchesResponse : [];

    return matches[0]?.operator?.name ?? fallbackLabel;
  } catch {
    return fallbackLabel;
  }
}

export function CompetitionResultsHeading({
  params,
  operatorLabel,
  resetOperatorHref,
  showBackButton = false,
  backHref = "/",
  resultCount,
}: {
  params: CompetitionResultsHeadingParams;
  operatorLabel?: string | null;
  resetOperatorHref?: string;
  showBackButton?: boolean;
  backHref?: string;
  resultCount?: number | null;
}) {
  const sortBy = params.sortBy ?? "valueRatio";
  const sortOrder = (params.sortOrder as "asc" | "desc" | undefined) ?? "desc";
  const section = params.section?.trim() || "";
  const searchTerm = params.search?.trim() || undefined;
  const explicitCategoryLabel = getCategoryTitleLabel(params.category);
  const instantOnly = params.instantPrizes === "true";
  const categoryLabel =
    explicitCategoryLabel ?? (instantOnly ? "Instants" : null);
  const sectionTitle = sectionBaseTitles[section];
  const sectionDefaultSort = sectionDefaultSorts[section];
  const explicitSortBy = params.sortBy?.trim() || undefined;
  const sortMatchesSectionDefault =
    sectionDefaultSort !== undefined &&
    (explicitSortBy === undefined ||
      (sectionDefaultSort.sortBy === sortBy &&
        sectionDefaultSort.sortOrder === sortOrder));
  const sectionActive = sectionTitle !== undefined && sortMatchesSectionDefault;
  const effectiveSectionTitle = sectionActive ? sectionTitle : undefined;
  const categoryLeadsTitle =
    !searchTerm &&
    effectiveSectionTitle === undefined &&
    categoryLabel !== null;
  const baseTitle = searchTerm
    ? `Search results for "${searchTerm}"`
    : categoryLeadsTitle
      ? categoryLabel
      : (effectiveSectionTitle ?? "All Competitions");
  const freeLeadsTitle =
    !searchTerm && sectionActive && section === "free-competitions";
  const closingKey = params.closing?.trim() || "";
  const closingLabel =
    sectionActive && section === "ending-today"
      ? null
      : (closingLabelMap[closingKey] ?? null);
  const spendParam = params.spend?.trim() || undefined;
  const spend = spendParam
    ? (() => {
        const n = Number(spendParam);
        return Number.isFinite(n) && n > 0 ? n : null;
      })()
    : null;
  const filterLabels = [
    categoryLeadsTitle ? null : categoryLabel,
    operatorLabel ?? null,
    closingLabel,
    params.minPrizeValue
      ? (() => {
          const value = Number(params.minPrizeValue);
          return Number.isFinite(value)
            ? `£${value.toLocaleString("en-GB")}+`
            : null;
        })()
      : null,
    params.freeOnly === "true" && !freeLeadsTitle ? "Free" : null,
    getSeasonalLabel(params.seasonal),
    instantOnly && explicitCategoryLabel !== null ? "Instants" : null,
  ].filter((value): value is string => Boolean(value));
  const sortPresentation = getCompetitionSortPresentation({
    sortBy,
    sortOrder,
    excludeInstant: params.excludeInstant === "true",
    excludeFree: params.excludeFree === "true",
    spend,
  });
  const sortSuffixRedundant =
    closingLabel !== null && sortPresentation?.identity === "endingSoon";
  const sortSuffix =
    sortMatchesSectionDefault || sortSuffixRedundant
      ? null
      : (sortPresentation?.headingSuffix ?? null);
  const titleToneClass =
    sectionActive && section === "ending-today"
      ? "text-[#991b1b] dark:text-[#fca5a5]"
      : "text-rr-green";

  return (
    <section className="pt-6">
      <div className="container">
        <div className="flex w-full min-w-0 items-start gap-3">
          {showBackButton ? (
            <Link
              href={backHref}
              aria-label="Back to home"
              className="shrink-0 inline-flex h-9 w-9 items-center justify-center rounded-md border border-rr-border bg-rr-surface text-rr-secondary transition-colors hover:bg-rr-elevated hover:text-rr-primary"
            >
              <IconArrowLeft size={18} />
            </Link>
          ) : null}
          <h1 className="min-w-0 flex-1 break-words text-2xl md:text-3xl font-semibold tracking-[-0.02em] text-rr-primary">
            <span className={cn("min-w-0 break-words", titleToneClass)}>
              {baseTitle}
            </span>
            {filterLabels.length > 0 ? ` - ${filterLabels.join(" - ")}` : ""}
            {sortSuffix ? <span> {sortSuffix}</span> : null}
            {typeof resultCount === "number" ? (
              <span className="ml-2 align-middle text-base font-normal text-rr-muted md:text-lg">
                ({resultCount.toLocaleString("en-GB")})
              </span>
            ) : null}
          </h1>
        </div>

        {operatorLabel && resetOperatorHref ? (
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-[10px] border border-rr-border bg-rr-surface px-3 py-2 text-sm text-rr-secondary">
            <span>
              Showing:{" "}
              <span className="font-medium text-rr-primary">
                {operatorLabel}
              </span>{" "}
              competitions
            </span>
            <Link
              href={resetOperatorHref}
              className="inline-flex items-center gap-1 rounded-full border border-rr-border px-2 py-1 text-xs text-rr-secondary no-underline transition-colors hover:bg-rr-elevated hover:text-rr-primary"
            >
              <IconX size={12} />
              Clear
            </Link>
          </div>
        ) : null}
      </div>
    </section>
  );
}

export function getFeaturedIds(competitions: Competition[]) {
  return competitions
    .filter(
      (competition) =>
        competition.valueRatio !== null && competition.valueRatio !== undefined,
    )
    .sort((a, b) => Number(b.valueRatio ?? 0) - Number(a.valueRatio ?? 0))
    .slice(0, 3)
    .map((competition) => competition.id);
}

const GRID_PAGE_SIZE = 24;
const FEATURED_COUNT = 3;

async function fetchCompetitionList(
  params: GetCompetitionsParams,
): Promise<Competition[]> {
  try {
    const response = await getCompetitions(params);
    return Array.isArray(response) ? response : [];
  } catch {
    return [];
  }
}

export async function CompetitionGrid({
  params,
}: {
  params?: GetCompetitionsParams;
} = {}) {
  const pageParams: GetCompetitionsParams = {
    ...params,
    page: 1,
    limit: GRID_PAGE_SIZE,
  };
  const featuredParams: GetCompetitionsParams = {
    ...params,
    page: 1,
    limit: FEATURED_COUNT,
    sortBy: "valueRatio",
    sortOrder: "desc",
  };

  const [competitions, featuredSource] = await Promise.all([
    fetchCompetitionList(pageParams),
    fetchCompetitionList(featuredParams),
  ]);

  const featuredIds = getFeaturedIds(featuredSource);
  const spend = params?.spend;
  const sortBy = params?.sortBy;
  const spendMetric =
    spend != null
      ? sortBy === "spendEntries"
        ? "entries"
        : sortBy === "spendPrize"
          ? "prize"
          : "odds"
      : undefined;

  return (
    <CompetitionGridPaged
      key={JSON.stringify(pageParams)}
      initialCompetitions={competitions}
      featuredIds={featuredIds}
      params={pageParams}
      pageSize={GRID_PAGE_SIZE}
      spendMetric={spendMetric}
    />
  );
}
