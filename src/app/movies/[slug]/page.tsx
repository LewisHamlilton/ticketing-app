import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Star } from "lucide-react";
import { SiteHeader } from "@/components/navigation/site-header";
import { SiteFooter } from "@/features/discovery/components/site-footer";
import { DateSelector } from "@/features/movies/components/date-selector";
import { ShowtimeList } from "@/features/movies/components/showtime-list";
import { TmdbNotice } from "@/features/movies/components/tmdb-notice";
import {
  toggleMovieFavourite,
  submitMovieReview,
} from "@/features/movies/actions";
import { getMovieDetailData } from "@/features/movies/lib/data";
import { prisma } from "@/server/db/client";
import { getCurrentUser } from "@/server/auth/authorization";

function average(ratings: number[]) {
  return ratings.length
    ? (
        ratings.reduce((total, rating) => total + rating, 0) / ratings.length
      ).toFixed(1)
    : null;
}

async function MovieDetailContent({
  params,
  searchParams,
}: PageProps<"/movies/[slug]">) {
  await connection();
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  let data: Awaited<ReturnType<typeof getMovieDetailData>>;
  try {
    data = await getMovieDetailData(
      slug,
      typeof query.city === "string" ? query.city : undefined,
      typeof query.date === "string" ? query.date : undefined,
    );
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error(
        "Movie detail query failed:",
        error instanceof Error
          ? `${error.name}: ${error.message}`
          : "unknown error",
      );
    }
    throw new Error("Movie details could not be loaded. Please try again.");
  }
  if (!data.movie) notFound();
  const [cities, user] = await Promise.all([
    prisma.city.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, slug: true },
    }),
    getCurrentUser(),
  ]);
  const favourite = user
    ? await prisma.favourite.findFirst({
        where: { userId: user.id, movieId: data.movie.id },
        select: { id: true },
      })
    : null;
  const localRating = average(data.movie.reviews.map(({ rating }) => rating));
  const trailerKey =
    data.trailer?.site === "YouTube" &&
    /^[A-Za-z0-9_-]{11}$/.test(data.trailer.key)
      ? data.trailer.key
      : null;
  type DetailShowtime = (typeof data.showtimes)[number];
  type CineviewShowtime = Omit<DetailShowtime, "auditorium"> & {
    auditorium: Omit<DetailShowtime["auditorium"], "cinema"> & {
      cinema: NonNullable<DetailShowtime["auditorium"]["cinema"]>;
    };
  };
  const cinemaGroups = new Map<
    string,
    {
      cinema: NonNullable<DetailShowtime["auditorium"]["cinema"]>;
      showtimes: CineviewShowtime[];
    }
  >();
  for (const showtime of data.showtimes) {
    const cinema = showtime.auditorium.cinema;
    if (!cinema) continue;
    const id = cinema.id;
    const group = cinemaGroups.get(id) ?? { cinema, showtimes: [] };
    group.showtimes.push({
      ...showtime,
      auditorium: { ...showtime.auditorium, cinema },
    });
    cinemaGroups.set(id, group);
  }
  return (
    <main className="min-h-screen bg-[#100f10] text-white">
      <SiteHeader cities={cities} selectedCity={data.city?.slug} />
      <section className="relative isolate min-h-[350px] overflow-hidden border-b border-white/[.07] sm:min-h-[450px]">
        {data.movie.backdropPath && (
          <Image
            src={data.movie.backdropPath}
            alt=""
            fill
            priority
            sizes="100vw"
            className="-z-20 object-cover opacity-35"
          />
        )}
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#100f10] via-[#100f10]/85 to-[#100f10]/35" />
        <div className="mx-auto grid min-h-[350px] max-w-[1440px] items-end gap-8 px-5 py-10 sm:min-h-[450px] sm:grid-cols-[190px_1fr] sm:items-center sm:px-8 lg:px-12">
          <div className="relative hidden aspect-[.69] overflow-hidden rounded-2xl bg-[#211d1e] ring-1 ring-white/10 sm:block">
            {data.movie.posterPath ? (
              <Image
                src={data.movie.posterPath}
                alt={`${data.movie.title} poster`}
                fill
                sizes="190px"
                className="object-cover"
              />
            ) : (
              <div className="grid h-full place-items-center text-white/30">
                CineView 3D
              </div>
            )}
          </div>
          <div className="max-w-3xl">
            <Link
              href="/movies"
              className="text-xs text-white/50 hover:text-white"
            >
              ← All movies
            </Link>
            <p className="mt-6 text-[10px] font-semibold tracking-[.2em] text-[#f36c71] uppercase">
              Movie details
            </p>
            <h1 className="mt-2 text-4xl font-semibold tracking-[-.05em] sm:text-6xl">
              {data.movie.title}
            </h1>
            <p className="mt-4 flex flex-wrap gap-x-3 gap-y-1 text-sm text-white/60">
              {data.movie.certificate && <span>{data.movie.certificate}</span>}
              {data.movie.runtimeMinutes && (
                <span>{data.movie.runtimeMinutes} min</span>
              )}
              {data.movie.releaseDate && (
                <span>
                  {new Intl.DateTimeFormat("en", {
                    dateStyle: "medium",
                    timeZone: "UTC",
                  }).format(data.movie.releaseDate)}
                </span>
              )}
              {data.movie.originalLanguage && (
                <span>{data.movie.originalLanguage.englishName}</span>
              )}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {data.movie.genres.map(({ genre }) => (
                <span
                  key={genre.id}
                  className="rounded-full border border-white/15 px-3 py-1 text-xs text-white/70"
                >
                  {genre.name}
                </span>
              ))}
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              {data.movie.tmdbVoteAverage != null && (
                <span className="inline-flex items-center gap-1.5 text-sm">
                  <Star
                    aria-hidden="true"
                    className="size-4 fill-[#ffc85a] text-[#ffc85a]"
                  />{" "}
                  TMDB {data.movie.tmdbVoteAverage.toFixed(1)}{" "}
                  <span className="text-white/40">
                    ({data.movie.tmdbVoteCount ?? 0} votes)
                  </span>
                </span>
              )}
              {trailerKey && (
                <a
                  href={`https://www.youtube-nocookie.com/embed/${trailerKey}`}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-full bg-[#ed3b43] px-4 py-2 text-sm font-semibold hover:bg-[#ff5158]"
                >
                  Watch trailer
                </a>
              )}
              <form action={toggleMovieFavourite}>
                <input type="hidden" name="movieId" value={data.movie.id} />
                <button
                  className="rounded-full border border-white/20 px-4 py-2 text-sm hover:border-[#f15a60]"
                  aria-label={
                    favourite ? "Remove from favourites" : "Add to favourites"
                  }
                >
                  {favourite ? "♥ Saved" : "♡ Add to favourites"}
                </button>
              </form>
            </div>
            {trailerKey && (
              <details className="mt-5 max-w-2xl">
                <summary className="w-fit cursor-pointer text-xs text-white/55 hover:text-white">
                  Play trailer
                </summary>
                <div className="mt-3 aspect-video overflow-hidden rounded-xl border border-white/10">
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${trailerKey}`}
                    title={`${data.movie.title} official trailer`}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allowFullScreen
                    className="h-full w-full"
                  />
                </div>
              </details>
            )}
          </div>
        </div>
      </section>
      <div className="mx-auto grid max-w-[1440px] gap-12 px-5 py-10 sm:px-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(300px,1fr)] lg:px-12">
        <div className="space-y-10">
          <section aria-labelledby="synopsis">
            <h2 id="synopsis" className="text-xl font-semibold">
              Synopsis
            </h2>
            <p className="mt-3 max-w-3xl text-sm leading-7 text-white/60">
              {data.movie.synopsis ||
                "A synopsis has not been added to the catalogue yet."}
            </p>
          </section>
          {(data.movie.cast.length > 0 || data.movie.crew.length > 0) && (
            <section aria-labelledby="credits">
              <h2 id="credits" className="text-xl font-semibold">
                Cast &amp; crew
              </h2>
              <div className="mt-4 grid gap-5 sm:grid-cols-2">
                <div>
                  <h3 className="text-xs font-semibold text-white/45">CAST</h3>
                  <ul className="mt-2 space-y-2">
                    {data.movie.cast.map(({ cast, characterName }) => (
                      <li key={cast.id} className="text-sm">
                        <span>{cast.name}</span>
                        {characterName && (
                          <span className="text-white/40">
                            {" "}
                            · {characterName}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-white/45">
                    DIRECTOR &amp; WRITING
                  </h3>
                  <ul className="mt-2 space-y-2">
                    {data.movie.crew.map(({ crew, job }) => (
                      <li key={`${crew.id}-${job}`} className="text-sm">
                        {crew.name}
                        <span className="text-white/40"> · {job}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>
          )}
          <section aria-labelledby="reviews">
            <h2 id="reviews" className="text-xl font-semibold">
              Audience reviews
            </h2>
            {localRating && (
              <p className="mt-2 text-sm text-white/55">
                CineView audience rating{" "}
                <strong className="text-white">{localRating}/5</strong> ·{" "}
                {data.movie.reviews.length} reviews
              </p>
            )}
            <ul className="mt-4 space-y-3">
              {data.movie.reviews.map((review) => (
                <li
                  key={review.id}
                  className="rounded-xl border border-white/[.08] bg-white/[.025] p-4"
                >
                  <p className="text-sm font-medium">
                    {review.title || `${review.rating}/5`}
                  </p>
                  <p className="mt-1 text-xs text-white/40">
                    {review.rating}/5 · {review.user.name ?? "CineView member"}
                  </p>
                  {review.body && (
                    <p className="mt-2 text-sm leading-6 text-white/60">
                      {review.body}
                    </p>
                  )}
                </li>
              ))}
            </ul>
            <form
              action={submitMovieReview}
              className="mt-5 grid gap-3 rounded-xl border border-white/[.08] p-4 sm:grid-cols-2"
            >
              <input type="hidden" name="movieId" value={data.movie.id} />
              <label className="text-xs text-white/55">
                Your rating
                <select
                  name="rating"
                  required
                  defaultValue="5"
                  className="mt-1 block h-10 w-full rounded-lg border border-white/10 bg-[#171516] px-3 text-sm text-white"
                >
                  {[5, 4, 3, 2, 1].map((rating) => (
                    <option key={rating} value={rating}>
                      {rating} / 5
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-xs text-white/55">
                Title
                <input
                  name="title"
                  maxLength={120}
                  className="mt-1 block h-10 w-full rounded-lg border border-white/10 bg-[#171516] px-3 text-sm text-white"
                />
              </label>
              <label className="text-xs text-white/55 sm:col-span-2">
                Review
                <textarea
                  name="body"
                  maxLength={4000}
                  rows={3}
                  className="mt-1 block w-full rounded-lg border border-white/10 bg-[#171516] p-3 text-sm text-white"
                />
              </label>
              <button className="h-10 rounded-lg bg-[#ed3b43] px-4 text-sm font-semibold sm:col-span-2">
                {user ? "Submit review" : "Sign in to submit review"}
              </button>
            </form>
          </section>
        </div>
        <aside className="self-start rounded-2xl border border-white/[.08] bg-[#171516] p-5 lg:sticky lg:top-24">
          <h2 className="text-xl font-semibold">Showtimes</h2>
          <p className="mt-1 text-xs text-white/45">
            Local schedules and dated source listings for{" "}
            {data.city?.name ?? "your city"}.
          </p>
          <DateSelector
            basePath={`/movies/${data.movie.slug}`}
            dates={data.dateOptions}
            selectedDate={data.selectedDate}
            city={data.city?.slug}
          />
          <div className="mt-3 space-y-6">
            {[...cinemaGroups.values()].map(({ cinema, showtimes }) => (
              <section
                key={cinema.id}
                className="border-t border-white/[.08] pt-4"
              >
                <Link
                  href={`/cinemas/${cinema.slug}?date=${encodeURIComponent(data.selectedDate)}&movie=${encodeURIComponent(slug)}`}
                  className="font-medium hover:text-[#ff7a7e]"
                >
                  {cinema.name}
                </Link>
                <p className="mt-1 text-xs text-white/45">{cinema.address}</p>
                <ShowtimeList showtimes={showtimes} />
              </section>
            ))}
            {data.externalShowtimes.length > 0 && (
              <section className="border-t border-amber-100/15 pt-4">
                <p className="mb-3 text-[10px] font-semibold tracking-[.16em] text-amber-100/65 uppercase">
                  Imported dated listings · not live inventory
                </p>
                {data.externalShowtimes.map((showtime) => (
                  <article
                    key={showtime.id}
                    className="mb-4 rounded-xl bg-white/[.03] p-3"
                  >
                    <Link
                      href={`/cinemas/listings/${showtime.theatre.city.slug}/${showtime.theatre.slug}?date=${encodeURIComponent(data.selectedDate)}&movie=${encodeURIComponent(slug)}`}
                      className="text-sm font-medium hover:text-[#ff7a7e]"
                    >
                      {showtime.theatre.name}
                    </Link>
                    <p className="mt-1 text-xs text-white/55">
                      {new Intl.DateTimeFormat("en", {
                        hour: "numeric",
                        minute: "2-digit",
                        timeZone: showtime.theatre.city.timezone,
                      }).format(showtime.startsAt)}
                      {showtime.format ? ` · ${showtime.format}` : ""}
                      {showtime.language ? ` · ${showtime.language}` : ""}
                    </p>
                    <a
                      href={showtime.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-flex text-[11px] text-white/45 underline underline-offset-4"
                    >
                      Check source listing
                    </a>
                  </article>
                ))}
              </section>
            )}
            {cinemaGroups.size === 0 && <ShowtimeList showtimes={[]} />}
          </div>
          <p className="mt-5 border-t border-white/[.08] pt-4 text-[11px] leading-5 text-white/40">
            CineView showtimes use local seat inventory and booking rules.
            Imported listings are dated references with source links; they have
            no verified CineView prices or seat inventory and cannot be booked
            here.
          </p>
        </aside>
      </div>
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <TmdbNotice
          configured={Boolean(process.env.TMDB_API_KEY?.trim())}
          unavailable={data.tmdbUnavailable}
        />
      </div>
      <SiteFooter />
    </main>
  );
}

export default function MovieDetailPage(props: PageProps<"/movies/[slug]">) {
  return (
    <Suspense
      fallback={
        <main
          className="min-h-screen bg-[#100f10] px-5 py-16 text-sm text-white/55"
          role="status"
        >
          Loading movie details…
        </main>
      }
    >
      <MovieDetailContent {...props} />
    </Suspense>
  );
}
