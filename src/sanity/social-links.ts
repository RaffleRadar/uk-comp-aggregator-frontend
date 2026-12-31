import { sanityClient } from "@/sanity/client";
import { SITE_SETTINGS } from "@/sanity/queries";

const DEFAULT_FACEBOOK_URL = "https://www.facebook.com/raffleradar";
const DEFAULT_INSTAGRAM_URL = "https://www.instagram.com/raffleradar.co.uk/";

export type SocialSettings = {
  facebookUrl?: string | null;
  instagramUrl?: string | null;
};

export function resolveSocialLinks(settings: SocialSettings | null) {
  return {
    facebookUrl: settings?.facebookUrl?.trim() || DEFAULT_FACEBOOK_URL,
    instagramUrl: settings?.instagramUrl?.trim() || DEFAULT_INSTAGRAM_URL,
  };
}

export async function getSocialLinks() {
  const settings = await sanityClient
    .fetch<SocialSettings | null>(
      SITE_SETTINGS,
      {},
      { next: { revalidate: 3600 } },
    )
    .catch(() => null);

  return resolveSocialLinks(settings);
}
