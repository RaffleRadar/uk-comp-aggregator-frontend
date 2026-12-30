import { AdCodeUnit } from "@/components/ads/ad-code-unit";
import { AdFrame } from "@/components/ads/ad-frame";
import type { Ad, ImageAd } from "@/lib/ad-rules";
import { AD_DESKTOP_MEDIA, adImageSources, hasSiteLabel } from "@/lib/ad-view";

const IMAGE_SIZES = "(min-width: 1200px) 1160px, calc(100vw - 2.5rem)";

function AdImageLink({ ad }: { ad: ImageAd }) {
  const { desktop, mobile } = adImageSources(ad);

  return (
    <a
      href={ad.href}
      target="_blank"
      rel="noopener sponsored"
      className="block overflow-hidden rounded-xl transition duration-200 ease-out hover:-translate-y-0.5 hover:shadow-[0_0_32px_-4px_var(--accent)] motion-reduce:transition-none motion-reduce:hover:translate-y-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rr-green"
    >
      <picture>
        <source
          media={AD_DESKTOP_MEDIA}
          srcSet={desktop.srcSet}
          sizes={IMAGE_SIZES}
          width={desktop.width}
          height={desktop.height}
        />
        <img
          src={mobile.src}
          srcSet={mobile.srcSet}
          sizes={IMAGE_SIZES}
          width={mobile.width}
          height={mobile.height}
          alt={ad.alt}
          loading="lazy"
          decoding="async"
          className="h-auto w-full"
        />
      </picture>
    </a>
  );
}

export function AdBanner({ ad, className }: { ad: Ad; className?: string }) {
  if (ad.kind === "code") return <AdCodeUnit ad={ad} className={className} />;

  return (
    <AdFrame hasLabel={hasSiteLabel(ad)} className={className}>
      <AdImageLink ad={ad} />
    </AdFrame>
  );
}
