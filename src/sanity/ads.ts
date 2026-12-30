import {
  toAd,
  type Ad,
  type AdDocument,
  type AdImageUrlBuilder,
  type AdPlacement,
} from "@/lib/ad-rules";
import { adsForPage } from "@/lib/ad-slot";
import { sanityClient, urlFor } from "@/sanity/client";

const ADS_TTL_SECONDS = 3600;

export const ADS_BY_PLACEMENT = `*[_type == "ad" && placement == $placement && isActive != false && (!defined(endsAt) || dateTime(endsAt) > dateTime(now()))] | order(_createdAt asc){
  _id,
  name,
  adType,
  desktopImage{..., "dimensions": asset->metadata.dimensions},
  mobileImage{..., "dimensions": asset->metadata.dimensions},
  url,
  alt,
  labelInImage,
  desktopCode,
  desktopCodeWidth,
  desktopCodeHeight,
  mobileCode,
  mobileCodeWidth,
  mobileCodeHeight,
  startsAt,
  endsAt
}`;

const buildImageUrl: AdImageUrlBuilder = (field, width) => {
  try {
    return urlFor(field as Parameters<typeof urlFor>[0])
      .width(width)
      .fit("max")
      .auto("format")
      .url();
  } catch {
    return null;
  }
};

export async function getAds(placement: AdPlacement): Promise<Ad[]> {
  try {
    const docs = await sanityClient.fetch<AdDocument[] | null>(
      ADS_BY_PLACEMENT,
      { placement },
      { next: { revalidate: ADS_TTL_SECONDS } },
    );
    if (!Array.isArray(docs)) return [];
    return docs.flatMap((doc) => {
      try {
        const ad = toAd(doc, placement, buildImageUrl);
        return ad ? [ad] : [];
      } catch {
        return [];
      }
    });
  } catch {
    return [];
  }
}

export async function getAdSlot(
  placement: AdPlacement,
): Promise<{ ads: Ad[]; renderedAt: number }> {
  const ads = await getAds(placement);
  const renderedAt = Date.now();
  return { ads: adsForPage(ads, renderedAt), renderedAt };
}
