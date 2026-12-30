import { AdSlot } from "@/components/ads/ad-slot";
import { getAdSlot } from "@/sanity/ads";

export async function MiddleAd({ className }: { className?: string }) {
  const { ads, renderedAt } = await getAdSlot("middle");

  if (ads.length === 0) return null;

  return (
    <div className="container hidden md:block">
      <AdSlot ads={ads} renderedAt={renderedAt} className={className} />
    </div>
  );
}
