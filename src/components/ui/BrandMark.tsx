import Link from "next/link";

interface BrandMarkProps {
  href?: string;
  inverted?: boolean;
  tagline?: string;
}

/**
 * Temporary UrTrip brand mark (SVG mountain crest + golden sun dot)
 * used until official visual brand assets are supplied via CMS.
 */
export function BrandMark({
  href = "/",
  inverted = false,
  tagline,
}: BrandMarkProps) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold rounded-md"
    >
      <span
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${
          inverted
            ? "border-white/20 bg-white/10"
            : "border-forest/15 bg-forest"
        }`}
      >
        <svg
          viewBox="0 0 36 36"
          className="h-6 w-6"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="24" cy="11" r="3.5" fill="#D6AD45" />
          <path
            d="M5 27L14.5 13L20.5 21.5L24.5 16.5L31 27H5Z"
            fill="#FFFFFF"
          />
        </svg>
      </span>
      <span className="flex flex-col leading-tight">
        <span
          className={`text-xl font-bold tracking-tight ${
            inverted ? "text-white" : "text-forest"
          }`}
        >
          Ur
          <span className={inverted ? "text-gold" : "text-gold-dark"}>
            Trip
          </span>
        </span>
        {tagline ? (
          <span
            className={`text-[11px] font-medium tracking-wide ${
              inverted ? "text-white/75" : "text-ink-muted"
            }`}
          >
            {tagline}
          </span>
        ) : null}
      </span>
    </Link>
  );
}
