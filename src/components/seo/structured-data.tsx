import { getStats } from "@/lib/api";
import { formatDrawsTracked } from "@/lib/live-figures";
import type { FaqEntry } from "@/lib/portable-text-faq";
import { CANONICAL_ORIGIN } from "@/lib/site";
import { getSocialLinks } from "@/sanity/social-links";

export async function OrganizationJsonLd() {
  const [stats, { facebookUrl, instagramUrl }] = await Promise.all([
    getStats().catch(() => null),
    getSocialLinks(),
  ]);
  const tracked = formatDrawsTracked(stats?.competitionsTrackedCount ?? 0);
  const data = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "RaffleRadar",
    url: CANONICAL_ORIGIN,
    logo: `${CANONICAL_ORIGIN}/logo-light.svg`,
    description: `Compares ${tracked} tracked UK prize draws from vetted operators by Real Odds and Value Ratio.`,
    sameAs: [facebookUrl, instagramUrl],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

export function OperatorJsonLd({
  name,
  url,
  slug,
  logoUrl,
  description,
  companyNumber,
  foundedYear,
  sameAs,
}: {
  name: string;
  url: string | null;
  slug: string;
  logoUrl: string | null;
  description: string | null;
  companyNumber: string | null;
  foundedYear: number | null;
  sameAs: string[];
}) {
  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name,
    url: `${CANONICAL_ORIGIN}/operators/${slug}`,
  };

  if (logoUrl) {
    data.logo = logoUrl;
  }
  if (description) {
    data.description = description;
  }
  if (foundedYear !== null && Number.isFinite(foundedYear)) {
    data.foundingDate = String(foundedYear);
  }
  if (companyNumber) {
    data.identifier = companyNumber;
  }
  const sameAsList: string[] = [];
  if (url) {
    sameAsList.push(url);
  }
  sameAsList.push(...sameAs);
  if (sameAsList.length) {
    data.sameAs = sameAsList;
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

export function WebSiteJsonLd() {
  const data = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "RaffleRadar",
    url: CANONICAL_ORIGIN,
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${CANONICAL_ORIGIN}/competitions?search={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

export function FaqPageJsonLd({ entries }: { entries: FaqEntry[] }) {
  if (entries.length === 0) return null;

  const data = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: entries.map((entry) => ({
      "@type": "Question",
      name: entry.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: entry.answer,
      },
    })),
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
