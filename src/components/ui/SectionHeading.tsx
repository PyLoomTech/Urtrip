interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  as?: "h1" | "h2";
  align?: "left" | "center";
  action?: React.ReactNode;
  className?: string;
}

export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  as = "h2",
  align = "left",
  action,
  className = "",
}: SectionHeadingProps) {
  const isCentered = align === "center";
  const HeadingTag = as;

  return (
    <div
      className={`flex flex-col gap-4 ${
        isCentered
          ? "items-center text-center"
          : "sm:flex-row sm:items-end sm:justify-between"
      } ${className}`}
    >
      <div className={isCentered ? "max-w-2xl" : "max-w-2xl"}>
        {eyebrow ? (
          <p className="text-xs font-bold uppercase tracking-widest text-gold-dark">
            {eyebrow}
          </p>
        ) : null}
        <HeadingTag className="mt-2 text-2xl font-bold tracking-tight text-forest sm:text-3xl">
          {title}
        </HeadingTag>
        {subtitle ? (
          <p className="mt-2 text-sm leading-relaxed text-ink-muted sm:text-base">
            {subtitle}
          </p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
