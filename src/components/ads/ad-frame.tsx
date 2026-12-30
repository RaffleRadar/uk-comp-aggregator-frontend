import type { ReactNode } from "react";
import { AD_LABEL } from "@/lib/ad-view";

export function AdFrame({
  hasLabel,
  className,
  children,
}: {
  hasLabel: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <aside aria-label={AD_LABEL} className={className}>
      {hasLabel ? (
        <p
          aria-hidden="true"
          className="mb-1 text-center text-[10px] font-medium uppercase leading-4 tracking-[0.12em] text-rr-secondary"
        >
          {AD_LABEL}
        </p>
      ) : null}
      {children}
    </aside>
  );
}
