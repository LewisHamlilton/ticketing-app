"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowDownRight, ArrowLeft, ArrowRight, Play } from "lucide-react";
import type { DiscoveryMovie } from "@/features/discovery/lib/data";

export function HeroCarousel({
  movies,
  city,
}: {
  movies: DiscoveryMovie[];
  city?: string;
}) {
  const [index, setIndex] = useState(0);
  if (!movies.length) return null;
  const movie = movies[index % movies.length];
  return (
    <section
      aria-label="Featured films"
      className="relative mx-auto max-w-[1440px] px-4 pt-5 sm:px-8 sm:pt-8 lg:px-12"
    >
      <div className="relative isolate min-h-[470px] overflow-hidden rounded-[26px] border border-white/[.08] bg-[#171516] sm:min-h-[520px] lg:min-h-[610px]">
        {movie.backdropPath && (
          <Image
            key={movie.id}
            src={movie.backdropPath}
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover object-[65%_center]"
          />
        )}
        <div className="absolute inset-0 z-0 bg-[linear-gradient(90deg,rgba(12,11,12,.96)_0%,rgba(12,11,12,.76)_37%,rgba(12,11,12,.16)_78%),linear-gradient(0deg,rgba(12,11,12,.82),transparent_40%)]" />
        <div className="relative z-10 flex min-h-[470px] max-w-2xl flex-col justify-end p-6 pb-16 sm:min-h-[520px] sm:p-10 sm:pb-20 lg:min-h-[610px] lg:p-14 lg:pb-24">
          <span className="mb-5 inline-flex w-fit items-center gap-2 rounded-full border border-[#ff7379]/35 bg-[#db333c]/15 px-3 py-1.5 text-[10px] font-semibold tracking-[.16em] text-[#ff9a9e] uppercase">
            <span className="size-1.5 rounded-full bg-[#fb535a] shadow-[0_0_12px_#fb535a]" />
            {movie.showtimes[0]
              ? "Featured in your city"
              : movie.metadataSource === "tmdb"
                ? "TMDB now-playing title"
                : "CineView demo catalog"}
          </span>
          <p className="mb-3 text-xs font-medium tracking-[.18em] text-white/60 uppercase">
            {movie.genres.map(({ genre }) => genre.name).join(" · ")}
          </p>
          <h1 className="max-w-xl text-4xl leading-[1.03] font-semibold tracking-[-.055em] text-white sm:text-5xl lg:text-7xl">
            {movie.title}
          </h1>
          <p className="mt-5 max-w-lg text-sm leading-6 text-white/70 sm:text-base">
            {movie.synopsis ?? "A story made for the big screen."}
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              href={`/movies/${movie.slug}${city ? `?city=${encodeURIComponent(city)}` : ""}`}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-[#ed3b43] px-5 text-sm font-semibold text-white shadow-[0_10px_28px_rgba(237,59,67,.25)] transition hover:bg-[#ff5158] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <Play aria-hidden="true" className="size-4 fill-current" />
              Explore film
            </Link>
            <Link
              href="#now-showing"
              className="inline-flex h-11 items-center gap-2 rounded-full border border-white/20 bg-white/[.06] px-5 text-sm font-medium text-white backdrop-blur transition hover:bg-white/10"
            >
              Discover more{" "}
              <ArrowDownRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
        </div>
        {movies.length > 1 && (
          <div className="absolute right-5 bottom-5 flex items-center gap-2 sm:right-8 sm:bottom-8">
            <span className="mr-2 text-xs text-white/60 tabular-nums">
              {String(index + 1).padStart(2, "0")}{" "}
              <span className="text-white/30">
                / {String(movies.length).padStart(2, "0")}
              </span>
            </span>
            <button
              type="button"
              aria-label="Previous featured film"
              onClick={() =>
                setIndex((index + movies.length - 1) % movies.length)
              }
              className="flex size-10 items-center justify-center rounded-full border border-white/20 bg-black/25 text-white transition hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white"
            >
              <ArrowLeft aria-hidden="true" className="size-4" />
            </button>
            <button
              type="button"
              aria-label="Next featured film"
              onClick={() => setIndex((index + 1) % movies.length)}
              className="flex size-10 items-center justify-center rounded-full border border-white/20 bg-black/25 text-white transition hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white"
            >
              <ArrowRight aria-hidden="true" className="size-4" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
