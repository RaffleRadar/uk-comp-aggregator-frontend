import { HeroIntro } from "@/components/home/hero-intro";
import { applyDrawsTracked } from "@/lib/live-figures";

function getTrimmedValue(value?: string | null): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function splitLastWord(value: string): {
  start: string;
  accent: string;
  tail: string;
} {
  const trimmed = value.trim();
  const tail = trimmed.match(/[.!?]+$/)?.[0] ?? "";
  const words = trimmed.slice(0, trimmed.length - tail.length);
  const accentIndex = words.lastIndexOf(" ") + 1;

  return {
    start: words.slice(0, accentIndex),
    accent: words.slice(accentIndex),
    tail,
  };
}

type HeroCopy = {
  heroEyebrow?: string;
  heroHeadingMobile?: string;
  heroHeadingDesktop?: string;
  heroSubheading?: string;
  heroEyebrowMobile?: string;
  heroSubheadingMobile?: string;
};

export function Hero({
  drawsTracked,
  copy,
}: {
  drawsTracked: number;
  copy?: HeroCopy;
}) {
  const eyebrow = getTrimmedValue(copy?.heroEyebrow);
  const mobileHeading = getTrimmedValue(copy?.heroHeadingMobile);
  const desktopHeading = getTrimmedValue(copy?.heroHeadingDesktop);
  const subheading = getTrimmedValue(copy?.heroSubheading);
  const mobileEyebrow = getTrimmedValue(copy?.heroEyebrowMobile);
  const mobileSubheading = getTrimmedValue(copy?.heroSubheadingMobile);
  const mobileHeadingParts = mobileHeading ? splitLastWord(mobileHeading) : null;
  const desktopHeadingParts = desktopHeading ? splitLastWord(desktopHeading) : null;

  return (
    <section className="bg-gradient-to-b from-rr-surface to-rr-bg">
      <div className="container py-4 lg:pt-14 lg:pb-6 text-center">
        <p className="hidden text-sm font-medium text-rr-green lg:block">
          {eyebrow ?? "UK competitions and prize draws, ranked by real value"}
        </p>

        <h1 className="mt-0 lg:mt-2 mx-auto max-w-3xl text-lg lg:text-5xl font-semibold tracking-[-0.02em] text-rr-primary leading-tight lg:leading-[1.05]">
          <span className="lg:hidden">
            {mobileHeadingParts ? (
              <>
                {mobileHeadingParts.start}
                <span className="text-rr-green">{mobileHeadingParts.accent}</span>
                {mobileHeadingParts.tail}
              </>
            ) : (
              <>
                UK Competitions &amp; <span className="text-rr-green">Prize Draws</span>
              </>
            )}
          </span>
          <span className="hidden lg:inline">
            {desktopHeadingParts ? (
              <>
                {desktopHeadingParts.start}
                <span className="text-rr-green">{desktopHeadingParts.accent}</span>
                {desktopHeadingParts.tail}
              </>
            ) : (
              <>
                Find better draws. Enter <span className="text-rr-green">smarter</span>.
              </>
            )}
          </span>
        </h1>

        {mobileEyebrow ? (
          <p className="lg:hidden mt-2 text-sm font-medium text-rr-green">
            {mobileEyebrow}
          </p>
        ) : null}
        <HeroIntro
          short={applyDrawsTracked(
            mobileSubheading ??
              "Compare {trackedCount} tracked UK prize draws by Real Odds and Value Ratio.",
            drawsTracked,
          )}
          full={applyDrawsTracked(
            subheading ??
              "Compare {trackedCount} tracked UK prize draws from vetted operators using Real Odds and Value Ratio. Find undersold competitions, compare ticket prices, sales and prize values, and get free email alerts when new draws match your interests.",
            drawsTracked,
          )}
        />
      </div>
    </section>
  );
}
