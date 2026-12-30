import type { Ad, AdCode, AdImage, AdScreen, CodeAd, ImageAd } from "./ad-rules";

export const AD_DESKTOP_MEDIA = "(min-width: 768px)";
export const AD_LABEL = "Advertisement";

const AD_IMAGE_WIDTHS = [640, 1160, 1740];

export type AdImageSource = {
  src: string;
  srcSet: string;
  width: number;
  height: number;
};

export type AdImageSources = {
  desktop: AdImageSource;
  mobile: AdImageSource;
};

function withWidth(url: string, width: number): string {
  const resized = new URL(url);
  resized.searchParams.set("w", String(width));
  return resized.toString();
}

export function toImageSource(image: AdImage): AdImageSource {
  const widths = [
    ...AD_IMAGE_WIDTHS.filter((width) => width < image.width),
    image.width,
  ];
  return {
    src: image.url,
    srcSet: widths
      .map((width) => `${withWidth(image.url, width)} ${width}w`)
      .join(", "),
    width: image.width,
    height: image.height,
  };
}

export function adImageSources(ad: ImageAd): AdImageSources {
  const desktop = toImageSource(ad.desktop);
  return { desktop, mobile: ad.mobile ? toImageSource(ad.mobile) : desktop };
}

export function hasSiteLabel(ad: Ad): boolean {
  return ad.kind === "code" || ad.showLabel;
}

function fits(code: AdCode | null, availableWidth: number): boolean {
  return code !== null && code.width <= availableWidth;
}

export function pickCodeScreen(
  ad: CodeAd,
  isDesktop: boolean,
  availableWidth: number,
): AdScreen | null {
  if (isDesktop && fits(ad.desktop, availableWidth)) return "desktop";
  return fits(ad.mobile, availableWidth) ? "mobile" : null;
}

export function adFrameDocument(html: string): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><base target="_blank"><style>html,body{margin:0;padding:0;overflow:hidden}</style></head><body>${html}</body></html>`;
}
