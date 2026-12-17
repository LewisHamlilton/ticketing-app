"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";

export function MovieQuickView({
  title,
  synopsis,
  genres,
  href,
}: {
  title: string;
  synopsis: string | null;
  genres: string;
  href: string;
}) {
  return (
    <Dialog
      title={title}
      trigger={
        <button
          type="button"
          className="absolute top-2.5 right-2.5 flex size-8 items-center justify-center rounded-full border border-white/20 bg-black/50 text-white opacity-0 backdrop-blur transition group-hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-white"
          aria-label={`Quick view: ${title}`}
        >
          <ArrowUpRight aria-hidden="true" className="size-4" />
        </button>
      }
    >
      <p className="text-xs font-medium tracking-wide text-[#ff7a7e]">
        {genres || "Feature film"}
      </p>
      <p className="mt-3 text-sm leading-6 text-white/65">
        {synopsis || "Synopsis will be available soon."}
      </p>
      <Link
        href={href}
        className="mt-5 inline-flex h-10 items-center rounded-full bg-[#ed3b43] px-4 text-xs font-semibold text-white"
      >
        Explore movie
      </Link>
    </Dialog>
  );
}
