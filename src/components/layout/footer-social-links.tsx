import { IconBrandFacebookFilled, IconBrandInstagram } from "@tabler/icons-react";
import { cn } from "@/lib/cn";

type FooterSocialLinksProps = {
  facebookUrl: string;
  instagramUrl: string;
  className?: string;
};

const linkClass =
  "-m-2.5 inline-flex h-11 w-11 items-center justify-center rounded-md text-rr-green transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rr-green";

export function FooterSocialLinks({
  facebookUrl,
  instagramUrl,
  className,
}: FooterSocialLinksProps) {
  return (
    <div className={cn("flex items-center gap-6", className)}>
      <a
        href={facebookUrl}
        target="_blank"
        rel="noreferrer"
        aria-label="RaffleRadar on Facebook"
        className={linkClass}
      >
        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-rr-green text-rr-bg">
          <IconBrandFacebookFilled size={16} aria-hidden="true" />
        </span>
      </a>
      <a
        href={instagramUrl}
        target="_blank"
        rel="noreferrer"
        aria-label="RaffleRadar on Instagram"
        className={linkClass}
      >
        <IconBrandInstagram size={28} stroke={2} aria-hidden="true" />
      </a>
    </div>
  );
}
