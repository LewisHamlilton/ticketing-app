import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function SectionHeading({
  eyebrow,
  title,
  description,
  href,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  href?: string;
}) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4 sm:mb-8">
      <div>
        {eyebrow && (
          <p className="mb-2 text-[10px] font-semibold tracking-[.2em] text-[#f36c71] uppercase">
            {eyebrow}
          </p>
        )}
        <h2 className="text-2xl font-semibold tracking-[-.04em] text-white sm:text-3xl">
          {title}
        </h2>
        {description && (
          <p className="mt-2 max-w-xl text-sm leading-6 text-white/45">
            {description}
          </p>
        )}
      </div>
      {href && (
        <Link
          href={href}
          className="mb-1 inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-white/55 transition hover:text-white"
        >
          View all <ArrowRight aria-hidden="true" className="size-3.5" />
        </Link>
      )}
    </div>
  );
}
