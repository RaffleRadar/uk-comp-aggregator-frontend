"use client";

import { useEffect, useState } from "react";
import { IconChevronRight } from "@tabler/icons-react";
import { CompetitionImage } from "@/components/ui/CompetitionImage";
import { ScrollTopLink } from "@/components/ui/scroll-top-link";
import {
  type LiveRadar,
  type LiveRadarItem,
  isOnRadar,
  sideText,
} from "@/lib/live-radar";
import { cn } from "@/lib/cn";

const ROTATE_MS = 5000;
const PRELOAD_MS = 1500;
const CLOCK_MS = 30000;

const KIND = {
  added: {
    label: "Just added",
    text: "text-rr-green",
    pill: "lg:bg-rr-green lg:text-rr-on-accent",
  },
  ended: {
    label: "Just ended",
    text: "text-rr-secondary",
    pill: "lg:bg-rr-secondary lg:text-rr-bg",
  },
  ending: {
    label: "Ending soon",
    text: "text-rr-warn",
    pill: "lg:bg-rr-warn lg:text-rr-bg",
  },
  selling: {
    label: "Selling fast",
    text: "text-rr-green",
    pill: "lg:bg-rr-green lg:text-rr-on-accent",
  },
} as const;

type SlidePosition = "current" | "previous" | "next";

const POSITION: Record<SlidePosition, string> = {
  current: "translate-y-0 opacity-100",
  previous: "-translate-y-full opacity-0",
  next: "invisible translate-y-full opacity-0",
};

export function LiveRadarStrip({ radar }: { radar: LiveRadar }) {
  const { generatedAt } = radar;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [preloaded, setPreloaded] = useState(false);
  const [nowMs, setNowMs] = useState(() => new Date(generatedAt).getTime());
  const items = radar.items.filter((item) => isOnRadar(item, nowMs));

  useEffect(() => {
    const timer = window.setTimeout(() => setPreloaded(true), PRELOAD_MS);

    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const tick = () => setNowMs(Date.now());
    const first = window.setTimeout(tick, 0);
    const timer = window.setInterval(tick, CLOCK_MS);

    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (paused || items.length < 2) return;

    const timer = window.setInterval(() => {
      setIndex((value) => (value + 1) % items.length);
      setNowMs(Date.now());
    }, ROTATE_MS);

    return () => window.clearInterval(timer);
  }, [paused, items.length]);

  if (items.length === 0) return null;

  const current = index % items.length;
  const next = (current + 1) % items.length;
  const previous = (current - 1 + items.length) % items.length;
  const slides: { itemIndex: number; position: SlidePosition }[] = [
    { itemIndex: current, position: "current" },
  ];

  if (preloaded && next !== current) {
    slides.push({ itemIndex: next, position: "next" });
  }
  if (preloaded && previous !== current && previous !== next) {
    slides.push({ itemIndex: previous, position: "previous" });
  }

  return (
    <section aria-label="Live Radar" className="container pb-2 lg:pb-5">
      <div
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
        className="rounded-xl border border-rr-border bg-rr-surface px-3 py-2 lg:flex lg:items-center lg:gap-4 lg:border-rr-green lg:px-5 lg:shadow-[0_0_20px_-10px_var(--accent)]"
      >
        <p className="flex shrink-0 items-center gap-2 text-sm font-semibold text-rr-primary lg:text-base">
          <span
            aria-hidden="true"
            className="h-2.5 w-2.5 rounded-full bg-rr-green"
          />
          Live Radar
        </p>
        <span
          aria-hidden="true"
          className="hidden h-7 w-0.5 shrink-0 rounded-full bg-rr-green lg:block"
        />
        <div className="relative mt-1.5 h-11 overflow-hidden lg:mt-0 lg:flex-1">
          {slides.map(({ itemIndex, position }) => (
            <LiveRadarSlide
              key={`${items[itemIndex].kind}-${items[itemIndex].slug}`}
              item={items[itemIndex]}
              position={position}
              nowMs={nowMs}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

function LiveRadarSlide({
  item,
  position,
  nowMs,
}: {
  item: LiveRadarItem;
  position: SlidePosition;
  nowMs: number;
}) {
  const kind = KIND[item.kind];
  const side = sideText(item, nowMs);
  const isCurrent = position === "current";

  return (
    <ScrollTopLink
      href={`/competitions/${item.slug}`}
      prefetch={false}
      aria-hidden={isCurrent ? undefined : true}
      tabIndex={isCurrent ? undefined : -1}
      className={cn(
        "group absolute inset-0 flex items-center gap-3 no-underline transition duration-500 ease-out motion-reduce:transition-none lg:gap-4",
        POSITION[position],
        !isCurrent && "pointer-events-none",
      )}
    >
      <span className="relative h-11 w-12 shrink-0 overflow-hidden rounded-md bg-rr-elevated lg:w-[72px]">
        <CompetitionImage
          src={item.imageUrl}
          alt=""
          fill
          sizes="72px"
          loading="eager"
          className="object-cover"
          unoptimized
        />
      </span>
      <span className="flex min-w-0 flex-1 flex-col lg:flex-row lg:items-center lg:gap-3">
        <span
          className={cn(
            "shrink-0 text-[11px] font-bold uppercase leading-4 tracking-wide lg:rounded-md lg:px-2.5 lg:py-1 lg:text-xs",
            kind.text,
            kind.pill,
          )}
        >
          {kind.label}
        </span>
        <span className="truncate text-sm font-semibold text-rr-primary lg:text-base">
          {item.prize}
        </span>
      </span>
      <span className="shrink-0 text-xs text-rr-secondary lg:text-sm">
        <span className="lg:hidden">{side.short}</span>
        <span className="hidden lg:inline">{side.long}</span>
      </span>
      <IconChevronRight
        aria-hidden="true"
        className="h-5 w-5 shrink-0 text-rr-muted transition-transform group-hover:translate-x-0.5"
      />
    </ScrollTopLink>
  );
}
