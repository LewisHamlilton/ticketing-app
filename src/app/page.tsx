import { Suspense } from "react";
import Link from "next/link";
import {
  ArrowRight,
  AudioLines,
  Expand,
  Glasses,
  Move3D,
  Sparkles,
} from "lucide-react";
import { SiteHeader } from "@/components/navigation/site-header";
import { SiteFooter } from "@/features/discovery/components/site-footer";
import { HeroCarousel } from "@/features/discovery/components/hero-carousel";
import { MovieCard } from "@/features/discovery/components/movie-card";
import { EventCard } from "@/features/discovery/components/event-card";
import { SectionHeading } from "@/features/discovery/components/section-heading";
import { EmptyState } from "@/features/discovery/components/empty-state";
import { PromoBanner } from "@/features/discovery/components/promo-banner";
import { getDiscoveryData } from "@/features/discovery/lib/data";
import { TmdbNotice } from "@/features/movies/components/tmdb-notice";

async function HomeContent({ searchParams }: PageProps<"/">) {
  const params = await searchParams;
  let data: Awaited<ReturnType<typeof getDiscoveryData>> | null = null;
  try {
    data = await getDiscoveryData(
      typeof params.city === "string" ? params.city : undefined,
    );
  } catch {
    /* Render a recoverable catalog state when local services are stopped. */
  }
  const movies = data?.movies ?? [];
  const nowShowing = data?.nowShowing ?? [];
  const currentlyListedIds = new Set(nowShowing.map((movie) => movie.id));
  const datedScheduleMovies = (data?.externalScheduleMovies ?? []).filter(
    (movie) => !currentlyListedIds.has(movie.id),
  );
  const comingSoon = data?.comingSoon ?? [];
  const trending = data?.trending ?? [];
  const favouriteGenres = new Set(data?.favouriteGenreIds ?? []);
  const recommended = [...movies].sort((a, b) => {
    const score = (movie: typeof a) =>
      movie.genres.filter(({ genre }) => favouriteGenres.has(genre.id)).length;
    return score(b) - score(a);
  });
  const formatLabels: Record<
    string,
    { title: string; text: string; icon: React.ReactNode }
  > = {
    PREMIUM_LARGE_FORMAT: {
      title: "Grand Screen",
      text: "Bigger canvas. Closer to the story.",
      icon: <Expand aria-hidden="true" className="size-5" />,
    },
    IMMERSIVE_AUDIO: {
      title: "Immersive Audio",
      text: "Hear every detail find its place.",
      icon: <AudioLines aria-hidden="true" className="size-5" />,
    },
    PANORAMIC: {
      title: "Panoramic",
      text: "Let the picture reach around you.",
      icon: <Glasses aria-hidden="true" className="size-5" />,
    },
    STANDARD: {
      title: "Classic Cinema",
      text: "The big-screen feeling, beautifully done.",
      icon: <Move3D aria-hidden="true" className="size-5" />,
    },
    EVENT: {
      title: "Live Events",
      text: "Gather for a night that happens once.",
      icon: <Sparkles aria-hidden="true" className="size-5" />,
    },
  };
  const formatTiles =
    data?.formats.map(({ format }) => formatLabels[format]).filter(Boolean) ??
    [];
  const percent = data?.coupon?.percentageBasisPoints
    ? Math.round(data.coupon.percentageBasisPoints / 100)
    : 0;

  return (
    <main className="min-h-screen overflow-hidden bg-[#100f10] text-white">
      <SiteHeader cities={data?.cities ?? []} selectedCity={data?.city?.slug} />
      {!data && (
        <div
          role="alert"
          className="mx-auto mt-4 max-w-[1440px] px-5 text-sm text-[#ff9a9e] sm:px-8 lg:px-12"
        >
          Demo catalog is temporarily unavailable. Check that PostgreSQL is
          running, then refresh.
        </div>
      )}
      <HeroCarousel city={data?.city?.slug} movies={movies.slice(0, 5)} />
      <div className="mx-auto max-w-[1440px] space-y-14 px-5 py-12 sm:space-y-20 sm:px-8 sm:py-16 lg:px-12">
        {data?.liveCatalog && (
          <TmdbNotice configured unavailable={data.tmdbUnavailable} />
        )}
        <section id="now-showing" className="scroll-mt-28">
          <SectionHeading
            eyebrow="On the big screen"
            title="Now showing"
            description={
              data?.liveCatalog
                ? `Live TMDB now-playing titles for ${data.usedRegionFallback ? "India" : (data.city?.name ?? "your region")}. CineView showtimes appear only when a local cinema has scheduled them.`
                : "Current seeded catalog fallback. Local showtimes are shown only when CineView has a schedule."
            }
            href="/movies"
          />
          {nowShowing.length ? (
            <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-5 lg:gap-x-6">
              {nowShowing.map((movie) => (
                <MovieCard
                  key={movie.id}
                  movie={movie}
                  city={data?.city?.slug}
                />
              ))}
            </div>
          ) : (
            <EmptyState title="No live now-playing titles available">
              {data?.liveCatalog
                ? `TMDB returned no current releases for ${data.city?.name ?? "this region"}${data.usedRegionFallback ? " or India" : "; try Mumbai or Bengaluru as a region fallback"}.`
                : "There are no scheduled movie showtimes in the local demo catalog right now."}
            </EmptyState>
          )}
        </section>
        {datedScheduleMovies.length > 0 && (
          <section id="dated-cinema-listings" className="scroll-mt-28">
            <SectionHeading
              eyebrow="Imported schedule snapshot"
              title={`Cinema listings in ${data?.city?.name ?? "your city"}`}
              description="Future times from the supplied dated dataset, shown in the cinema's local timezone. These are source references, not a live feed or CineView seat inventory; verify with the cinema before relying on them."
              href={`/cinemas?city=${encodeURIComponent(data?.city?.slug ?? "singapore")}`}
            />
            <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-5 lg:gap-x-6">
              {datedScheduleMovies.map((movie) => (
                <MovieCard
                  key={movie.id}
                  movie={movie}
                  city={data?.city?.slug}
                />
              ))}
            </div>
          </section>
        )}
        <section id="coming-soon" className="scroll-mt-28">
          <SectionHeading
            eyebrow="First look"
            title="Coming soon"
            description={
              data?.liveCatalog
                ? "Upcoming titles from the selected TMDB region."
                : "Upcoming titles from the seeded catalog fallback."
            }
            href="/movies"
          />
          {comingSoon.length ? (
            <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-5">
              {comingSoon.map((movie) => (
                <MovieCard
                  key={movie.id}
                  movie={movie}
                  city={data?.city?.slug}
                />
              ))}
            </div>
          ) : (
            <EmptyState title="No upcoming titles available">
              {data?.liveCatalog
                ? "TMDB did not return upcoming releases for this region."
                : "No future release dates are present in the local fallback catalog."}
            </EmptyState>
          )}
        </section>
        <section id="trending" className="scroll-mt-28">
          <SectionHeading
            eyebrow="The conversation"
            title="Trending movies"
            description={
              data?.liveCatalog
                ? "Popular films from the selected TMDB region."
                : "Popular picks from local demo reviews and showtimes."
            }
            href="/movies"
          />
          {trending.length ? (
            <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-5">
              {trending.map((movie) => (
                <MovieCard
                  key={movie.id}
                  movie={movie}
                  city={data?.city?.slug}
                />
              ))}
            </div>
          ) : (
            <EmptyState title="Nothing trending just yet">
              Movies will appear when the catalog has listings.
            </EmptyState>
          )}
        </section>
        <section id="recommended" className="scroll-mt-28">
          <SectionHeading
            eyebrow="Picked for you"
            title="Recommended movies"
            description={
              data?.isPersonalized
                ? "Ranked using your saved genres and favourite movies."
                : "Popular picks from local ratings and upcoming showtimes. Save favourites or choose genres in preferences for personalized results."
            }
          />
          {recommended.length ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {recommended.slice(0, 3).map((movie) => (
                <MovieCard
                  key={movie.id}
                  movie={movie}
                  city={data?.city?.slug}
                  variant="compact"
                />
              ))}
            </div>
          ) : (
            <EmptyState title="Recommendations are warming up">
              Add a favourite to build a personalized selection.
            </EmptyState>
          )}
        </section>
        <section id="formats" className="scroll-mt-28">
          <SectionHeading
            eyebrow="Find your format"
            title="A more immersive kind of night"
            description="Explore the cinema formats available in your selected city."
            href="/auditorium"
          />
          {formatTiles.length ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {formatTiles.map((format) => (
                <Link
                  href="/auditorium"
                  key={format.title}
                  className="group rounded-2xl border border-white/[.09] bg-[#191718] p-5 transition hover:-translate-y-0.5 hover:border-[#ed3b43]/40"
                >
                  <span className="mb-8 flex size-10 items-center justify-center rounded-xl bg-[#ed3b43]/10 text-[#ff777c]">
                    {format.icon}
                  </span>
                  <h3 className="text-sm font-semibold text-white">
                    {format.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-5 text-white/45">
                    {format.text}
                  </p>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState title="Cinema formats are not available">
              Format listings will appear for the selected city when cinemas are
              seeded.
            </EmptyState>
          )}
        </section>
        <section id="events" className="scroll-mt-28">
          <SectionHeading
            eyebrow="Beyond the screen"
            title="Events near you"
            description="Live experiences from the seeded demo catalog."
            href="/events"
          />
          {data?.events.length ? (
            <div className="grid gap-4 md:grid-cols-2">
              {data.events.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          ) : (
            <EmptyState title="No events in this city yet">
              Published events with upcoming showtimes will appear here.
            </EmptyState>
          )}
        </section>
        {percent > 0 && data?.coupon && (
          <PromoBanner code={data.coupon.code} percent={percent} />
        )}
        <section
          id="sports"
          className="scroll-mt-28 rounded-2xl border border-white/[.08] bg-[linear-gradient(110deg,rgba(237,59,67,.10),transparent_60%),#191718] p-6 sm:flex sm:items-center sm:justify-between sm:p-8"
        >
          <div>
            <p className="text-[10px] font-semibold tracking-[.2em] text-[#f36c71] uppercase">
              A growing lineup
            </p>
            <h2 className="mt-2 text-xl font-semibold text-white">
              More ways to spend the night.
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-white/45">
              Sports and plays are ready for the catalog, but no listings are
              seeded in this demo yet.
            </p>
          </div>
          <Link
            href="/sports"
            className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-white hover:text-[#ff777c] sm:mt-0"
          >
            Browse categories{" "}
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </section>
      </div>
      <SiteFooter />
    </main>
  );
}

export default function Home(props: PageProps<"/">) {
  return (
    <Suspense
      fallback={
        <main
          className="min-h-screen bg-[#100f10] px-5 py-16 text-sm text-white/55"
          role="status"
        >
          Loading CineView discovery…
        </main>
      }
    >
      <HomeContent {...props} />
    </Suspense>
  );
}
