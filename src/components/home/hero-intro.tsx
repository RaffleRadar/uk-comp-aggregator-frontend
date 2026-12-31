"use client";

import { useId, useState } from "react";
import { cn } from "@/lib/cn";

export function HeroIntro({ short, full }: { short: string; full: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const fullId = useId();

  return (
    <div className="mx-auto mt-1 max-w-[800px] text-[13px] leading-5 text-rr-secondary lg:mt-4 lg:text-lg lg:leading-7 lg:text-rr-primary">
      <p className={cn("lg:hidden", isOpen && "hidden")}>{short}</p>
      <p id={fullId} className={cn("lg:block", !isOpen && "hidden")}>
        {full}
      </p>
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={fullId}
        onClick={() => setIsOpen((value) => !value)}
        className="px-3 py-1 font-medium text-rr-green lg:hidden"
      >
        {isOpen ? "Show less" : "Read more"}
      </button>
    </div>
  );
}
