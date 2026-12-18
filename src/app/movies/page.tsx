import Link from "next/link";
import { Suspense } from "react";
import { SiteHeader } from "@/components/navigation/site-header";
import { SiteFooter } from "@/features/discovery/components/site-footer";
import { MovieCard } from "@/features/discovery/components/movie-card";
import { EmptyState } from "@/features/discovery/components/empty-state";
import { MovieFilters } from "@/features/movies/components/movie-filters";
import { TmdbNotice } from "@/features/movies/components/tmdb-notice";
import { getMovieCatalogData } from "@/features/movies/lib/data";

async function MoviesContent({ searchParams }: PageProps<"/movies">) {
  const params = await searchParams;
  const filters = {
    query: typeof params.q === "string" ? params.q : "",
    genre: typeof params.genre === "string" ? params.genre : "",
    language: typeof params.language === "string" ? params.language : "",
    format: typeof params.format === "string" ? params.format : "",
    status: typeof params.status === "string" ? params.status : "all",
    sort: typeof params.sort === "string" ? params.sort : "",
    city: typeof params.city === "string" ? params.city : undefined,
  };
  let data: Awaited<ReturnType<typeof getMovieCatalogData>> | null = null;
  try {
    data = await getMovieCatalogData(filters);
  } catch {
    // The page retains a clear recovery state when the database is offline.
  }
  const now = new Date();
  const nowShowing = (data?.movies ?? []).filter(
    (movie) => movie.showtimes.length > 0 || movie.externalShowtimes.length > 0,
  );
  const comingSoon = (data?.movies ?? []).filter(
    (movie) => movie.releaseDate && movie.releaseDate > now,
  );
  const filtered =
    filters.status === "now"
      ? nowShowing
      : filters.status === "coming"
        ? comingSoon
        : (data?.movies ?? []);
  return (
    <main className="min-h-screen bg-[#100f10] text-white">
      <SiteHeader cities={data?.cities ?? []} selectedCity={data?.city?.slug} />
      <div className="mx-auto min-h-[65vh] max-w-[1440px] px-5 py-12 sm:px-8 sm:py-16 lg:px-12">
        <Link href="/" className="text-xs text-white/45 hover:text-white">
          ← Home
        </Link>
        <p className="mt-8 text-[10px] font-semibold tracking-[.2em] text-[#f36c71] uppercase">
          The film guide
        </p>
        <h1 className="mt-2 text-4xl font-semibold tracking-[-.05em] sm:text-5xl">
          Explore movies
        </h1>
        <p className="mt-3 max-w-xl text-sm leading-6 text-white/50">
          Discover films and check locally scheduled or imported dated cinema
          listings in {data?.city?.name ?? "your city"}.
        </p>
        {data && (
          <MovieFilters
            {...filters}
            genres={data.genres}
            languages={data.languages}
          />
        )}
        {!data ? (
          <div role="alert" className="mt-10">
            <EmptyState title="Catalog temporarily unavailable">
              Start PostgreSQL and refresh to load the seeded movie catalog.
            </EmptyState>
          </div>
        ) : (
          <>
            <TmdbNotice
              configured={data.tmdbConfigured}
              unavailable={data.tmdbUnavailable}
            />
            <p className="mt-5 text-xs text-white/40" aria-live="polite">
              {filtered.length} {filtered.length === 1 ? "movie" : "movies"}{" "}
              found
            </p>
            {filtered.length ? (
              <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-5 lg:gap-x-6">
                {filtered.map((movie, index) => (
                  <MovieCard
                    key={movie.id}
                    movie={movie}
                    priority={index < 4}
                  />
                ))}
              </div>
            ) : (
              <div className="mt-10">
                <EmptyState
                  title={
                    filters.query
                      ? "No matching movies"
                      : "No movies match these filters"
                  }
                >
                  Try a different search or clear one of the filters.
                </EmptyState>
              </div>
            )}
          </>
        )}
      </div>
      <SiteFooter />
    </main>
  );
}

export default function MoviesPage(props: PageProps<"/movies">) {
  return (
    <Suspense
      fallback={
        <main
          className="min-h-screen bg-[#100f10] px-5 py-16 text-sm text-white/55"
          role="status"
        >
          Loading movie catalogue…
        </main>
      }
    >
      <MoviesContent {...props} />
    </Suspense>
  );
}
