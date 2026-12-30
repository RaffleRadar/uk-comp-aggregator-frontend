import Image from "next/image";
import { sanityClient } from "@/sanity/client";
import { SITE_SETTINGS } from "@/sanity/queries";
import { ScrollTopLink } from "@/components/ui/scroll-top-link";
import { FooterNewsletter } from "@/components/layout/footer-newsletter";
import { FooterSocialLinks } from "@/components/layout/footer-social-links";

type FooterLink = {
  label: string;
  href: string;
};

type FooterColumn = {
  heading?: string | null;
  links?: FooterLink[] | null;
};

type SiteSettingsData = {
  footerColumns?: FooterColumn[] | null;
  footerLinks?: FooterLink[] | null;
  footerCopyright?: string | null;
  footerDisclaimer?: string | null;
  footerTagline?: string | null;
  facebookUrl?: string | null;
  instagramUrl?: string | null;
};

const DEFAULT_FACEBOOK_URL = "https://www.facebook.com/raffleradar";
const DEFAULT_INSTAGRAM_URL = "https://www.instagram.com/raffleradar.co.uk/";

function isExternalHref(href: string) {
  return href.startsWith("http://") || href.startsWith("https://");
}

export async function Footer({ compact = false }: { compact?: boolean } = {}) {
  let settings: SiteSettingsData | null = null;

  try {
    settings = await sanityClient.fetch<SiteSettingsData | null>(
      SITE_SETTINGS,
      {},
      { next: { revalidate: 3600 } },
    );
  } catch {
    settings = null;
  }

  const footerColumns =
    settings?.footerColumns?.filter((column) => (column.links?.length ?? 0) > 0) ?? [];

  const fallbackColumns =
    footerColumns.length === 0 && settings?.footerLinks?.length
      ? [
          {
            heading: null,
            links: settings.footerLinks,
          },
        ]
      : [];

  const columns = footerColumns.length ? footerColumns : fallbackColumns;
  const facebookUrl = settings?.facebookUrl?.trim() || DEFAULT_FACEBOOK_URL;
  const instagramUrl = settings?.instagramUrl?.trim() || DEFAULT_INSTAGRAM_URL;
  const currentYear = new Date().getFullYear();
  const footerCopyright =
    settings?.footerCopyright?.trim() || `© ${currentYear} RaffleRadar. All rights reserved.`;
  const footerDisclaimer = settings?.footerDisclaimer?.trim() || "";
  const footerTagline =
    settings?.footerTagline?.trim() ||
    "Track every UK prize competition in one place — real odds, real value, no noise.";

  return (
    <footer className={compact ? "mt-6 border-t border-rr-border bg-rr-bg md:mt-8" : "mt-10 border-t border-rr-border bg-rr-bg md:mt-20"}>
      <div className="container py-8 md:py-16">
        <div className="grid grid-cols-1 gap-y-8 lg:grid-cols-[minmax(0,26rem)_auto] lg:grid-rows-[auto_1fr] lg:justify-between lg:gap-x-16 lg:gap-y-8">
          <div className="max-w-[26rem] lg:col-start-1 lg:row-start-1">
            <ScrollTopLink
              href="/"
              className="inline-flex items-end gap-3.5 text-rr-primary no-underline"
              aria-label="RaffleRadar home"
            >
              <Image
                src="/favnew.svg"
                alt="RaffleRadar"
                width={68}
                height={68}
                className="-ml-2 h-16 w-16 shrink-0 md:h-[68px] md:w-[68px]"
                priority
              />
              <span className="text-lg font-semibold leading-none tracking-[-0.4px] md:text-xl">
                RAFFLE<span className="text-rr-green">RADAR</span>
              </span>
            </ScrollTopLink>
            <p className="mt-4 text-sm leading-6 text-rr-muted">
              {footerTagline}
            </p>
          </div>

          {columns.length ? (
            <div className="w-full lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:w-auto">
              <div className="hidden gap-10 sm:grid sm:grid-cols-2 lg:grid-cols-3 lg:gap-14">
                {columns.map((column, index) => (
                  <div key={`${column.heading ?? "footer"}-${index}`} className="min-w-[150px]">
                    {column.heading ? (
                      <h2 className="mb-4 text-xs font-semibold uppercase tracking-[0.14em] text-rr-muted">
                        {column.heading}
                      </h2>
                    ) : null}

                    <ul className="space-y-3">
                      {(column.links ?? []).map((link) => (
                        <li key={`${link.label}-${link.href}`}>
                          {isExternalHref(link.href) ? (
                            <a
                              href={link.href}
                              target="_blank"
                              rel="noreferrer"
                              className="text-sm text-rr-secondary no-underline transition-colors hover:text-rr-primary"
                            >
                              {link.label}
                            </a>
                          ) : (
                            <ScrollTopLink
                              href={link.href}
                              className="text-sm text-rr-secondary no-underline transition-colors hover:text-rr-primary"
                            >
                              {link.label}
                            </ScrollTopLink>
                          )}
                        </li>
                      ))}
                    </ul>

                    {index === columns.length - 1 ? (
                      <div className="mt-8">
                        <h2 className="mb-4 text-xs font-semibold uppercase tracking-[0.14em] text-rr-muted">
                          Follow us
                        </h2>
                        <FooterSocialLinks facebookUrl={facebookUrl} instagramUrl={instagramUrl} />
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>

              <div className="w-full sm:hidden">
                {columns.map((column, index) => (
                  <details
                    key={`m-${column.heading ?? "footer"}-${index}`}
                    className="group border-b border-rr-border"
                  >
                    <summary className="flex cursor-pointer list-none items-center justify-between py-4 text-xs font-semibold uppercase tracking-[0.14em] text-rr-primary [&::-webkit-details-marker]:hidden">
                      {column.heading ?? "Links"}
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        className="text-rr-muted transition-transform duration-300 group-open:rotate-180"
                        aria-hidden
                      >
                        <path
                          d="M6 9l6 6 6-6"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </summary>
                    <ul className="space-y-3 pb-5 pt-1">
                      {(column.links ?? []).map((link) => (
                        <li key={`m-${link.label}-${link.href}`}>
                          {isExternalHref(link.href) ? (
                            <a
                              href={link.href}
                              target="_blank"
                              rel="noreferrer"
                              className="text-sm text-rr-secondary no-underline transition-colors hover:text-rr-green"
                            >
                              {link.label}
                            </a>
                          ) : (
                            <ScrollTopLink
                              href={link.href}
                              className="text-sm text-rr-secondary no-underline transition-colors hover:text-rr-green"
                            >
                              {link.label}
                            </ScrollTopLink>
                          )}
                        </li>
                      ))}
                    </ul>
                  </details>
                ))}
                <div className="flex items-center justify-between pt-6">
                  <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-rr-primary">
                    Follow us
                  </h2>
                  <FooterSocialLinks facebookUrl={facebookUrl} instagramUrl={instagramUrl} />
                </div>
              </div>
            </div>
          ) : null}

          <FooterNewsletter className="w-full max-w-[26rem] lg:col-start-1 lg:row-start-2 lg:self-start" />
        </div>

        <div className="mt-8 flex flex-col gap-3 pt-2 md:mt-12 md:border-t md:border-rr-border md:pt-6">
          <p className="text-sm text-rr-muted">{footerCopyright}</p>
          {footerDisclaimer ? (
            <p className="text-xs leading-6 text-rr-muted">{footerDisclaimer}</p>
          ) : null}
        </div>
      </div>
    </footer>
  );
}
