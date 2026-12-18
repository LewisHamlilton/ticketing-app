import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { MovieQuickView } from "@/features/discovery/components/movie-quick-view";
import type { DiscoveryMovie } from "@/features/discovery/lib/data";

export function MovieCard({
  movie,
  city,
  variant = "poster",
  priority = false,
}: {
  movie: DiscoveryMovie;
  city?: string;
  variant?: "poster" | "compact";
  priority?: boolean;
}) {
  const localRating = movie.reviews.length
    ? (
        movie.reviews.reduce((total, review) => total + review.rating, 0) /
        movie.reviews.length
      ).toFixed(1)
    : null;
  const rating =
    localRating ??
    (movie.tmdbVoteAverage ? movie.tmdbVoteAverage.toFixed(1) : null);
  const image = movie.posterPath ?? movie.backdropPath;
  const importedShowtime = movie.externalShowtimes?.[0];
  const movieHref = `/movies/${movie.slug}${city ? `?city=${encodeURIComponent(city)}` : ""}`;
  return (
    <article
      className={`group relative min-w-0 ${variant === "compact" ? "grid grid-cols-[86px_1fr] gap-3" : ""}`}
    >
      <Link
        href={movieHref}
        aria-label={`Explore ${movie.title}`}
        className={`relative block overflow-hidden rounded-2xl bg-[#201c1d] ring-1 ring-white/[.08] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f25b60] ${variant === "compact" ? "aspect-[.72]" : "aspect-[.69]"}`}
      >
        {image ? (
          <Image
            src={image}
            alt={`${movie.title} artwork`}
            fill
            loading={priority ? "eager" : "lazy"}
            sizes={
              variant === "compact"
                ? "86px"
                : "(max-width: 640px) 42vw, (max-width: 1024px) 25vw, 220px"
            }
            className="object-cover transition duration-500 group-hover:scale-[1.04]"
          />
        ) : (
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_20%,#8a3438,transparent_50%),linear-gradient(145deg,#2d2629,#101011)]"
          />
        )}
        <Badge className="absolute top-2.5 left-2.5 border-white/15 bg-black/45 text-white backdrop-blur">
          {movie.certificate ?? "Cinema"}
        </Badge>
        {rating && (
          <span className="absolute bottom-2.5 left-2.5 flex items-center gap-1 rounded-full bg-black/65 px-2 py-1 text-[10px] text-white backdrop-blur">
            <Star
              aria-hidden="true"
              className="size-3 fill-[#ffc85a] text-[#ffc85a]"
            />
            {rating}
          </span>
        )}
        <span className="absolute right-2.5 bottom-2.5 flex size-8 translate-y-2 items-center justify-center rounded-full bg-[#ed3b43] text-white opacity-0 transition group-hover:translate-y-0 group-hover:opacity-100">
          <ArrowUpRight aria-hidden="true" className="size-4" />
        </span>
      </Link>
      <MovieQuickView
        title={movie.title}
        synopsis={movie.synopsis}
        genres={movie.genres.map(({ genre }) => genre.name).join(" · ")}
        href={movieHref}
      />
      <div className={variant === "compact" ? "min-w-0 py-1" : "pt-3"}>
        <Link
          href={movieHref}
          className="line-clamp-2 text-sm leading-5 font-semibold text-white transition hover:text-[#ff7a7e]"
        >
          {movie.title}
        </Link>
        <p className="mt-1.5 line-clamp-1 text-xs text-white/45">
          {movie.genres.map(({ genre }) => genre.name).join(" · ") ||
            "Feature film"}
        </p>
        {movie.metadataSource === "seed-demo" && (
          <span className="mt-2 inline-flex rounded-full border border-white/10 px-2 py-0.5 text-[9px] text-white/40">
            Demo listing
          </span>
        )}
        {movie.metadataSource !== "seed-demo" && !movie.showtimes.length && (
          <span className="mt-2 inline-flex rounded-full border border-amber-200/15 px-2 py-0.5 text-[9px] text-amber-100/60">
            {importedShowtime
              ? "Dated source listing · not bookable here"
              : "No CineView times yet"}
          </span>
        )}
        {importedShowtime && (
          <p className="mt-2 line-clamp-2 text-[10px] leading-4 text-white/45">
            {new Intl.DateTimeFormat("en", {
              hour: "numeric",
              minute: "2-digit",
              timeZone: importedShowtime.theatre.city.timezone,
            }).format(importedShowtime.startsAt)}
            {importedShowtime.format ? ` · ${importedShowtime.format}` : ""}
            {` · ${importedShowtime.theatre.name}`}
          </p>
        )}
        {variant === "compact" && (
          <p className="mt-3 text-xs text-white/55">
            {movie.runtimeMinutes
              ? `${movie.runtimeMinutes} min`
              : "Runtime TBA"}
          </p>
        )}
      </div>
    </article>
  );
}
