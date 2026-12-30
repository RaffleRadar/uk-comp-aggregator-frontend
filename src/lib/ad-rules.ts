export const MAX_AD_IMAGE_WIDTH = 2320;
export const MAX_AD_CODE_LENGTH = 20000;
export const MAX_AD_ALT_LENGTH = 120;

export type AdScreen = "desktop" | "mobile";
export type AdDimension = "width" | "height";

export const AD_CODE_SIZE_LIMITS: Record<
  AdScreen,
  Record<AdDimension, { min: number; max: number }>
> = {
  desktop: { width: { min: 120, max: 1160 }, height: { min: 30, max: 600 } },
  mobile: { width: { min: 120, max: 360 }, height: { min: 30, max: 300 } },
};

export type AdPlacement = "middle";

export type AdImage = {
  url: string;
  width: number;
  height: number;
};

export type AdCode = {
  html: string;
  width: number;
  height: number;
};

type AdBase = {
  id: string;
  name: string;
  placement: AdPlacement;
  startsAt: string | null;
  endsAt: string | null;
};

export type ImageAd = AdBase & {
  kind: "image";
  desktop: AdImage;
  mobile: AdImage | null;
  href: string;
  alt: string;
  showLabel: boolean;
};

export type CodeAd = AdBase & {
  kind: "code";
  desktop: AdCode;
  mobile: AdCode | null;
};

export type Ad = ImageAd | CodeAd;

export type AdImageField = {
  asset?: unknown;
  dimensions?: { width?: number | null; height?: number | null } | null;
} | null;

export type AdDocument = {
  _id: string;
  name?: string | null;
  adType?: string | null;
  desktopImage?: AdImageField;
  mobileImage?: AdImageField;
  url?: string | null;
  alt?: string | null;
  labelInImage?: boolean | null;
  desktopCode?: string | null;
  desktopCodeWidth?: number | null;
  desktopCodeHeight?: number | null;
  mobileCode?: string | null;
  mobileCodeWidth?: number | null;
  mobileCodeHeight?: number | null;
  startsAt?: string | null;
  endsAt?: string | null;
};

export type AdImageUrlBuilder = (
  field: NonNullable<AdImageField>,
  width: number,
) => string | null;

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function codeSizeError(
  screen: AdScreen,
  dimension: AdDimension,
  value: unknown,
): string | null {
  const { min, max } = AD_CODE_SIZE_LIMITS[screen][dimension];
  if (typeof value !== "number" || !Number.isInteger(value)) {
    return "Use a whole number.";
  }
  return value < min || value > max
    ? `Use a value from ${min} to ${max}.`
    : null;
}

function positive(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) && value > 0
    ? value
    : null;
}

export function safeAdUrl(value: unknown): string | null {
  const candidate = text(value);
  if (!candidate) return null;
  try {
    const url = new URL(candidate);
    const isWeb = url.protocol === "https:" || url.protocol === "http:";
    return isWeb && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

function toImage(
  field: AdImageField | undefined,
  buildImageUrl: AdImageUrlBuilder,
): AdImage | null {
  const sourceWidth = positive(field?.dimensions?.width);
  const sourceHeight = positive(field?.dimensions?.height);
  if (!field?.asset || !sourceWidth || !sourceHeight) return null;

  const width = Math.max(
    1,
    Math.min(Math.round(sourceWidth), MAX_AD_IMAGE_WIDTH),
  );
  const height = Math.max(1, Math.round((sourceHeight * width) / sourceWidth));
  const url = buildImageUrl(field, width);

  return url ? { url, width, height } : null;
}

function toCode(
  screen: AdScreen,
  code: unknown,
  width: unknown,
  height: unknown,
): AdCode | null {
  const html = text(code);
  if (
    !html ||
    html.length > MAX_AD_CODE_LENGTH ||
    codeSizeError(screen, "width", width) !== null ||
    codeSizeError(screen, "height", height) !== null
  ) {
    return null;
  }
  return { html, width: width as number, height: height as number };
}

export function toAd(
  doc: AdDocument,
  placement: AdPlacement,
  buildImageUrl: AdImageUrlBuilder,
): Ad | null {
  const name = text(doc.name) || "Advertisement";
  const base: AdBase = {
    id: doc._id,
    name,
    placement,
    startsAt: doc.startsAt ?? null,
    endsAt: doc.endsAt ?? null,
  };

  if (doc.adType === "code") {
    const desktop = toCode(
      "desktop",
      doc.desktopCode,
      doc.desktopCodeWidth,
      doc.desktopCodeHeight,
    );
    if (!desktop) return null;
    return {
      ...base,
      kind: "code",
      desktop,
      mobile: toCode(
        "mobile",
        doc.mobileCode,
        doc.mobileCodeWidth,
        doc.mobileCodeHeight,
      ),
    };
  }

  const desktop = toImage(doc.desktopImage, buildImageUrl);
  const href = safeAdUrl(doc.url);
  if (!desktop || !href) return null;

  return {
    ...base,
    kind: "image",
    desktop,
    mobile: toImage(doc.mobileImage, buildImageUrl),
    href,
    alt: text(doc.alt) || name,
    showLabel: doc.labelInImage !== true,
  };
}

function timeOf(value: string | null): number | null {
  if (!value) return null;
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? null : time;
}

export function isAdLive(ad: Ad, nowMs: number): boolean {
  const startsAt = timeOf(ad.startsAt);
  const endsAt = timeOf(ad.endsAt);
  if (startsAt !== null && startsAt > nowMs) return false;
  if (endsAt !== null && endsAt <= nowMs) return false;
  return true;
}
