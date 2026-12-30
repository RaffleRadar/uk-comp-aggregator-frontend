"use client";

import { useEffect, useRef, useState } from "react";
import { AdFrame } from "@/components/ads/ad-frame";
import { useConsent } from "@/contexts/consent-context";
import type { AdScreen, CodeAd } from "@/lib/ad-rules";
import {
  AD_DESKTOP_MEDIA,
  AD_LABEL,
  adFrameDocument,
  hasSiteLabel,
  pickCodeScreen,
} from "@/lib/ad-view";
import { cn } from "@/lib/cn";

export function AdCodeUnit({
  ad,
  className,
}: {
  ad: CodeAd;
  className?: string;
}) {
  const { accepted } = useConsent();
  const containerRef = useRef<HTMLDivElement>(null);
  const [screen, setScreen] = useState<AdScreen | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const desktop = window.matchMedia(AD_DESKTOP_MEDIA);
    const update = () =>
      setScreen(pickCodeScreen(ad, desktop.matches, container.clientWidth));
    const observer = new ResizeObserver(update);

    observer.observe(container);
    desktop.addEventListener("change", update);

    return () => {
      observer.disconnect();
      desktop.removeEventListener("change", update);
    };
  }, [ad]);

  const code = accepted && screen ? ad[screen] : null;

  return (
    <div className={cn("w-full", className, !code && "!my-0 !py-0")}>
      <div ref={containerRef}>
        {code ? (
          <AdFrame hasLabel={hasSiteLabel(ad)}>
            <iframe
              key={`${ad.id}-${screen}`}
              title={AD_LABEL}
              srcDoc={adFrameDocument(code.html)}
              width={code.width}
              height={code.height}
              sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation"
              referrerPolicy="strict-origin-when-cross-origin"
              loading="lazy"
              className="mx-auto block border-0"
            />
          </AdFrame>
        ) : null}
      </div>
    </div>
  );
}
