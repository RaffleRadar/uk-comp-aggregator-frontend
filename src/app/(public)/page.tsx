import { Suspense } from "react";
import type { Metadata } from "next";
import { MiddleAd } from "@/components/ads/middle-ad";
import {
  CompetitionGrid,
  CompetitionResultsHeading,
  resolveCompetitionOperatorLabel,
} from "@/components/competitions/competition-grid";
import { SaveSearchButton } from "@/components/competitions/save-search-button";
import { CompetitionSection } from "@/components/home/competition-section";
import { Hero, type HeroStats } from "@/components/home/hero";
import { LiveRadarStrip } from "@/components/home/live-radar-strip";
import { QuickActions } from "@/components/home/quick-actions";
import { FilterBar } from "@/components/layout/filter-bar";
import { OrganizationJsonLd, WebSiteJsonLd } from "@/components/seo/structured-data";
import {
  getCompetitions,
  getCompetitionsTotal,
  getMostUndersold,
  getOperators,
  getRecentlyEnded,
  getStats,
  getTopOpportunities,
} from "@/lib/api";
import { getLiveRadar } from "@/lib/live-radar";
import { buildOpenGraph, buildTwitter } from "@/lib/og";
import { withActiveSeasonalFilter } from "@/lib/seasonal";
import { getSiteContent as getSanitySiteContent } from "@/sanity/queries";
import type { Competition } from "@/types/competition";

const ogTitle = "RaffleRadar | UK Competitions & Prize Draw Finder";
const ogDescription = "Compare live UK prize draws by real odds and real value. No noise, just the numbers.";

export const metadata: Metadata = {
  title: ogTitle,
  description:
    "Compare live UK prize draws by real odds and real value. See which competitions are undersold, which are closing soon, and which offer the best value for money.",
  alternates: { canonical: "/" },
  openGraph: buildOpenGraph({
    title: ogTitle,
    description: ogDescription,
    path: "/",
  }),
  twitter: buildTwitter({
    title: ogTitle,
    description: ogDescription,
  }),
};

type HomePageSearchParams = {
  category?: string;
  closing?: string;
  search?: string;
  sortBy?: string;
  sortOrder?: string;
  spend?: string;
  operator?: string;
  minPrizeValue?: string;
  freeOnly?: string;
  seasonal?: string;
  instantPrizes?: string;
  excludeInstant?: string;
  excludeFree?: string;
  section?: string;
};

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<HomePageSearchParams>;
}) {
  const params = withActiveSeasonalFilter(await searchParams);
  const hasFilters = !!(
    params.category ||
    params.closing ||
    params.search ||
    params.sortBy ||
    params.spend ||
    params.sortOrder ||
    params.operator ||
    params.minPrizeValue ||
    params.freeOnly ||
    params.seasonal ||
    params.instantPrizes ||
    params.excludeInstant ||
    params.excludeFree ||
    params.section
  );
  const instantOnly = params.instantPrizes === "true";
  const includesGamesCategory =
    instantOnly ||
    (params.category?.split(",").some((value) => value.trim().toLowerCase() === "games") ??
      false);

  if (hasFilters) {
    const [operatorLabel, resultCount] = await Promise.all([
      resolveCompetitionOperatorLabel(params),
      getCompetitionsTotal({
        category: params.category,
        closing: params.closing,
        search: params.search,
        sortBy: params.sortBy,
        spend: params.spend ? Number(params.spend) : undefined,
        sortOrder: params.sortOrder,
        operator: params.operator,
        minPrizeValue: params.minPrizeValue
          ? Number(params.minPrizeValue)
          : undefined,
        freeOnly: params.freeOnly === "true",
        seasonal: params.seasonal,
        instantPrizes: instantOnly || undefined,
        excludeInstant: !instantOnly && params.excludeInstant === "true",
        excludeFree: params.excludeFree === "true",
        excludeGames: !includesGamesCategory,
      }),
    ]);

    return (
      <main>
        <OrganizationJsonLd />
        <WebSiteJsonLd />
        <Suspense fallback={null}>
          <FilterBar />
        </Suspense>
        <MiddleAd className="pt-3" />
        <Suspense fallback={null}>
          <SaveSearchButton />
        </Suspense>
        <CompetitionResultsHeading
          params={params}
          operatorLabel={operatorLabel}
          resultCount={resultCount}
        />
        <Suspense fallback={null}>
          <CompetitionGrid
            params={{
              category: params.category,
              closing: params.closing,
              search: params.search,
              sortBy: params.sortBy,
              spend: params.spend ? Number(params.spend) : undefined,
              sortOrder: params.sortOrder,
              operator: params.operator,
              minPrizeValue: params.minPrizeValue
                ? Number(params.minPrizeValue)
                : undefined,
              freeOnly: params.freeOnly === "true",
              seasonal: params.seasonal,
              instantPrizes: instantOnly || undefined,
              excludeInstant: !instantOnly && params.excludeInstant === "true",
              excludeFree: params.excludeFree === "true",
              excludeGames: !includesGamesCategory,
              limit: 500,
            }}
          />
        </Suspense>
      </main>
    );
  }

  const liveRadarPromise = getLiveRadar();
  let topOpportunities: Competition[] = [];
  let freeCompetitions: Competition[] = [];
  let topPrizes: Competition[] = [];
  let undersold: Competition[] = [];
  let recentlyEnded: Competition[] = [];
  let bestValue: Competition[] = [];
  let endingToday: Competition[] = [];
  let siteContent = null;
  let stats: HeroStats = {
    competitionsCount: 0,
    competitionsTrackedCount: 0,
    operatorsCount: 0,
    lastUpdatedAt: null,
  };

  try {
    const [
      topOpportunitiesResult,
      freeCompetitionsResult,
      topPrizesResult,
      undersoldResult,
      recentlyEndedResult,
      bestValueResult,
      endingTodayResult,
      statsResult,
      operatorsResult,
      siteContentResult,
    ] = await Promise.all([
      getTopOpportunities({
        limit: 8,
        excludeGames: true,
        excludeTickets: true,
      }),
      getCompetitions({
        freeOnly: true,
        sortBy: "createdAt",
        sortOrder: "desc",
        excludeSoldOut: true,
        excludeGames: true,
        excludeTickets: true,
        limit: 4,
      }),
      getCompetitions({
        minPrizeValue: 5000,
        category: "cars,houses,bikes",
        sortBy: "prizeValue",
        sortOrder: "desc",
        excludeGames: true,
        excludeTickets: true,
        limit: 4,
      }),
      getMostUndersold({
        limit: 8,
        excludeGames: true,
        excludeTickets: true,
      }),
      getRecentlyEnded(4),
      getCompetitions({
        sortBy: "percentSold",
        sortOrder: "desc",
        excludeInstant: true,
        excludeFree: true,
        excludeSoldOut: true,
        excludeGames: true,
        excludeTickets: true,
        limit: 4,
      }),
      getCompetitions({
        sortBy: "endsAt",
        sortOrder: "asc",
        closing: "today",
        excludeInstant: true,
        excludeFree: true,
        excludeGames: true,
        excludeTickets: true,
        excludeSoldOut: true,
        limit: 4,
      }),
      getStats(),
      getOperators(),
      getSanitySiteContent(),
    ]);

    topOpportunities = topOpportunitiesResult as Competition[];
    freeCompetitions = freeCompetitionsResult as Competition[];
    topPrizes = topPrizesResult as Competition[];
    undersold = undersoldResult as Competition[];
    recentlyEnded = recentlyEndedResult as Competition[];
    bestValue = bestValueResult as Competition[];
    endingToday = endingTodayResult as Competition[];
    siteContent = siteContentResult;
    stats = {
      ...statsResult,
      operatorsCount: operatorsResult.filter(
        (operator) => (operator.activeCompetitionsCount ?? 0) > 0,
      ).length,
    };
  } catch {
    topOpportunities = [];
    freeCompetitions = [];
    topPrizes = [];
    undersold = [];
    recentlyEnded = [];
    bestValue = [];
    endingToday = [];
    siteContent = null;
  }

  try {
    siteContent = siteContent ?? (await getSanitySiteContent());
  } catch {
    siteContent = siteContent ?? null;
  }

  const liveRadar = await liveRadarPromise;

  const heroCopy = {
    heroEyebrow: siteContent?.heroEyebrow ?? undefined,
    heroHeadingMobile: siteContent?.heroHeadingMobile ?? undefined,
    heroHeadingDesktop: siteContent?.heroHeadingDesktop ?? undefined,
    heroSubheading: siteContent?.heroSubheading ?? undefined,
    heroEyebrowMobile: siteContent?.heroEyebrowMobile ?? undefined,
    heroSubheadingMobile: siteContent?.heroSubheadingMobile ?? undefined,
  };

  return (
    <main>
      <OrganizationJsonLd />
      <WebSiteJsonLd />
      <Suspense fallback={null}>
        <FilterBar />
      </Suspense>
      <Hero stats={stats} copy={heroCopy} />
      {liveRadar ? <LiveRadarStrip radar={liveRadar} /> : null}
      <QuickActions
        title={siteContent?.quickActionsTitle?.trim() || "What are you looking for?"}
      />
      <MiddleAd className="pb-1 pt-2 lg:pt-0" />
      <CompetitionSection
        titleStart={siteContent?.section1TitleStart?.trim() || "Top"}
        titleAccent={siteContent?.section1TitleAccent?.trim() || "Opportunities"}
        subtitle={siteContent?.section1Subtitle?.trim() || "Best chances to win right now"}
        viewAllHref="/competitions?section=top-opportunities&sortBy=opportunityScore&sortOrder=desc&excludeTickets=true"
        competitions={topOpportunities}
      />
      <CompetitionSection
        titleStart={siteContent?.section2TitleStart?.trim() || "Most undersold"}
        titleAccent={siteContent?.section2TitleAccent?.trim() || "ending soon"}
        subtitle={siteContent?.section2Subtitle?.trim() || "Low-sold competitions closing today"}
        viewAllHref="/competitions?section=most-undersold&sortBy=undersoldCascade&sortOrder=asc&excludeTickets=true"
        competitions={undersold}
      />
      <CompetitionSection
        titleStart={siteContent?.section7TitleStart?.trim() || "FREE"}
        titleAccent={siteContent?.section7TitleAccent?.trim() || "COMPETITIONS"}
        subtitle={siteContent?.section7Subtitle?.trim() || "The latest free-to-enter draws"}
        viewAllHref="/competitions?section=free-competitions&freeOnly=true&sortBy=createdAt&sortOrder=desc&excludeSoldOut=true&excludeTickets=true"
        competitions={freeCompetitions}
      />
      <CompetitionSection
        titleStart={siteContent?.section4TitleStart?.trim() || "Top Prizes"}
        titleAccent={siteContent?.section4TitleAccent?.trim() || "right now"}
        subtitle={siteContent?.section4Subtitle?.trim() || "The biggest draws right now — cars, homes and bikes worth winning"}
        viewAllHref="/competitions?section=top-prizes&minPrizeValue=5000&category=cars,houses,bikes&sortBy=prizeValue&sortOrder=desc&excludeTickets=true"
        competitions={topPrizes}
      />
      <CompetitionSection
        titleStart={siteContent?.section5TitleStart?.trim() || "Selling"}
        titleAccent={siteContent?.section5TitleAccent?.trim() || "fast"}
        subtitle={siteContent?.section5Subtitle?.trim() || "These competitions are almost gone — very few tickets left, so act fast"}
        viewAllHref="/competitions?section=selling-fast&sortBy=percentSold&sortOrder=desc&excludeInstant=true&excludeFree=true&excludeSoldOut=true&excludeTickets=true"
        competitions={bestValue}
      />
      <CompetitionSection
        titleStart={siteContent?.section6TitleStart?.trim() || "Ending"}
        titleAccent={siteContent?.section6TitleAccent?.trim() || "today"}
        subtitle={siteContent?.section6Subtitle?.trim() || "Last chance — these draws close tonight"}
        viewAllHref="/competitions?section=ending-today&sortBy=endsAt&sortOrder=asc&closing=today&excludeInstant=true&excludeFree=true&excludeSoldOut=true&excludeTickets=true"
        competitions={endingToday}
        accentTone="red"
      />
      <CompetitionSection
        titleStart={siteContent?.section3TitleStart?.trim() || "Recent"}
        titleAccent={siteContent?.section3TitleAccent?.trim() || "draws"}
        subtitle={siteContent?.section3Subtitle?.trim() || "Just finished — how they sold before the draw"}
        viewAllHref="/recent-draws"
        competitions={recentlyEnded}
        cardVariant="ended"
      />
    </main>
  );
}
