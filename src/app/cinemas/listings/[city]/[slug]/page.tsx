import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/navigation/site-header";
import { SiteFooter } from "@/features/discovery/components/site-footer";
import { DateSelector } from "@/features/movies/components/date-selector";
import { getTheatreListingDetailData } from "@/features/cinemas/lib/data";
import { prisma } from "@/server/db/client";

async function ImportedTheatreContent({
  params,
  searchParams,
}: PageProps<"/cinemas/listings/[city]/[slug]">) {
  const [{ city: citySlug, slug }, query] = await Promise.all([
    params,
    searchParams,
  ]);
  const movie = typeof query.movie === "string" ? query.movie : undefined;
  const data = await getTheatreListingDetailData(
    citySlug,
    slug,
    typeof query.date === "string" ? query.date : undefined,
    movie,
  );
  if (!data) notFound();
  const cities = await prisma.city.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
    select: { id: true, name: true, slug: true },
  });

  return (
    <main className="min-h-screen bg-[#100f10] text-white">
      <SiteHeader cities={cities} selectedCity={data.city.slug} />
      <div className="mx-auto min-h-[65vh] max-w-[1200px] px-5 py-12 sm:px-8 lg:px-12">
        <Link
          href={`/cinemas?city=${encodeURIComponent(data.city.slug)}&date=${encodeURIComponent(data.selectedDate)}`}
          className="text-xs text-white/45 hover:text-white"
        >
          ← All cinemas in {data.city.name}
        </Link>
        <p className="mt-8 text-[10px] font-semibold tracking-[.2em] text-amber-200/75 uppercase">
          Imported source listing · {data.theatre.coverage} coverage
        </p>
        <h1 className="mt-2 text-4xl font-semibold tracking-[-.05em] sm:text-5xl">
          {data.theatre.name}
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-white/50">
          Dated schedule for {data.city.name}; times use {data.city.timezone}.
          CineView has no verified auditorium, prices, seat inventory, or
          checkout connection for this source. Confirm the schedule at the
          cinema before traveling.
        </p>
        <a
          href={data.theatre.sourceUrl}
          target="_blank"
          rel="noreferrer"
          className="mt-4 inline-flex text-sm text-[#ff9a9e] underline underline-offset-4"
        >
          Open original listing
        </a>
        <section className="mt-9" aria-labelledby="imported-date-heading">
          <h2 id="imported-date-heading" className="text-lg font-semibold">
            Select a date
          </h2>
          <DateSelector
            basePath={`/cinemas/listings/${data.city.slug}/${data.theatre.slug}`}
            dates={data.dateOptions}
            selectedDate={data.selectedDate}
            movie={movie}
            city={data.city.slug}
          />
        </section>
        <section
          className="mt-10"
          aria-labelledby="imported-screenings-heading"
        >
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2
                id="imported-screenings-heading"
                className="text-2xl font-semibold"
              >
                Screenings
              </h2>
              <p className="mt-1 text-xs text-white/40">
                Dataset date:{" "}
                {new Intl.DateTimeFormat("en", {
                  dateStyle: "long",
                  timeZone: "UTC",
                }).format(data.theatre.datasetDate)}
              </p>
            </div>
            <span className="text-xs text-white/45">
              {data.theatre.showtimes.length} unexpired listings
            </span>
          </div>
          {data.theatre.showtimes.length ? (
            <ul className="mt-5 grid gap-3 sm:grid-cols-2">
              {data.theatre.showtimes.map((showtime) => (
                <li
                  key={showtime.id}
                  className="rounded-xl border border-white/[.08] bg-[#171516] p-4"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-medium">{showtime.movieTitle}</h3>
                    <time
                      className="text-sm font-semibold text-[#ff9a9e]"
                      dateTime={showtime.startsAt.toISOString()}
                    >
                      {new Intl.DateTimeFormat("en", {
                        hour: "numeric",
                        minute: "2-digit",
                        timeZone: data.city.timezone,
                      }).format(showtime.startsAt)}
                    </time>
                  </div>
                  <p className="mt-2 text-xs text-white/45">
                    {[showtime.format, showtime.language]
                      .filter(Boolean)
                      .join(" · ") || "Format and language not supplied"}
                  </p>
                  <Link
                    href={{
                      pathname: "/auditorium/preview",
                      query: {
                        movie: showtime.movieTitle,
                        theatre: data.theatre.name,
                        ...(showtime.format ? { format: showtime.format } : {}),
                      },
                    }}
                    className="mt-3 mr-4 inline-flex rounded-lg bg-[#b62632] px-3 py-2 text-xs font-semibold text-white"
                  >
                    Preview seats in 2D / 3D
                  </Link>
                  <a
                    href={showtime.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-flex text-xs text-white/60 underline underline-offset-4 hover:text-white"
                  >
                    Check this screening at the source
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-5 rounded-xl border border-dashed border-white/10 px-4 py-8 text-sm text-white/45">
              {movie
                ? "No upcoming screenings for the selected movie on this date."
                : "No upcoming screenings in the supplied dataset for this date."}
            </p>
          )}
        </section>
      </div>
      <SiteFooter />
    </main>
  );
}

export default function ImportedTheatrePage(
  props: PageProps<"/cinemas/listings/[city]/[slug]">,
) {
  return (
    <Suspense
      fallback={
        <main
          className="min-h-screen bg-[#100f10] px-5 py-16 text-white"
          role="status"
        >
          Loading theatre screenings…
        </main>
      }
    >
      <ImportedTheatreContent {...props} />
    </Suspense>
  );
}
