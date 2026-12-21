import type { ReactNode } from "react";
import { Suspense } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Footer } from "@/components/layout/Footer";
import { ScrollReset } from "@/components/ui/scroll-reset";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <AppShell>
      <div className="flex flex-col">
        <Suspense fallback={null}>
          <ScrollReset />
        </Suspense>
        <div className="min-h-screen flex-1">{children}</div>
        <Footer />
      </div>
    </AppShell>
  );
}
