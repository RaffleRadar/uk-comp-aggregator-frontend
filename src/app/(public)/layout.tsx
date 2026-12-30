import type { ReactNode } from "react";
import { Suspense } from "react";
import { AdTopSlot } from "@/components/ads/ad-top-slot";
import { AppShell } from "@/components/layout/app-shell";
import { Footer } from "@/components/layout/Footer";
import { ScrollReset } from "@/components/ui/scroll-reset";
import { getAdSlot } from "@/sanity/ads";

export default async function PublicLayout({
  children,
}: {
  children: ReactNode;
}) {
  const { ads, renderedAt } = await getAdSlot("middle");

  return (
    <AppShell>
      <div className="flex flex-col">
        <Suspense fallback={null}>
          <ScrollReset />
        </Suspense>
        <div className="min-h-screen flex-1">
          <AdTopSlot ads={ads} renderedAt={renderedAt} />
          {children}
        </div>
        <Footer />
      </div>
    </AppShell>
  );
}
