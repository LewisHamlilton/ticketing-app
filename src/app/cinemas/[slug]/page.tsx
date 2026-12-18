import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/navigation/site-header";
import { SiteFooter } from "@/features/discovery/components/site-footer";
import { DateSelector } from "@/features/movies/components/date-selector";
import { ShowtimeList } from "@/features/movies/components/showtime-list";
import { displayFormat } from "@/features/movies/lib/formats";
import { getCinemaDetailData } from "@/features/cinemas/lib/data";
import { prisma } from "@/server/db/client";

const facilityNames: Record<string, string> = {
  PARKING: "Parking",
  FOOD_AND_BEVERAGE: "Food & beverage",
  ACCESSIBLE_ENTRY: "Accessible entry",
  WHEELCHAIR_SEATING: "Wheelchair seating",
  RECLINER_SEATING: "Recliner seating",
  RESTROOM: "Restrooms",
  PUBLIC_TRANSIT: "Public transit",
  PREPAID_PARKING: "Prepaid parking",
};

async function CinemaDetailContent({
  params,
  searchParams,
}: PageProps<"/cinemas/[slug]">) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const movie = typeof query.movie === "string" ? query.movie : undefined;
  const data = await getCinemaDetailData(
    slug,
    typeof query.date === "string" ? query.date : undefined,
    movie,
  ).catch(() => null);
  if (!data) notFound();
  const cities = await prisma.city.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
    select: { id: true, name: true, slug: true },
  });
  const cinema = data.cinema;
  return (
    <main className="min-h-screen bg-[#100f10] text-white">
      <SiteHeader cities={cities} selectedCity={cinema.city.slug} />
      <div className="mx-auto min-h-[65vh] max-w-[1440px] px-5 py-12 sm:px-8 lg:px-12">
        <Link
          href="/cinemas"
          className="text-xs text-white/45 hover:text-white"
        >
          ← Cinemas
        </Link>
        <p className="mt-8 text-[10px] font-semibold tracking-[.2em] text-[#f36c71] uppercase">
          {cinema.city.name}
        </p>
        <h1 className="mt-2 text-4xl font-semibold tracking-[-.05em] sm:text-5xl">
          {cinema.name}
        </h1>
        <p className="mt-3 text-sm text-white/55">
          {cinema.address}
          {cinema.postalCode ? ` · ${cinema.postalCode}` : ""}
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          {cinema.facilities.map((facility) => (
            <span
              key={facility.id}
              className="rounded-full border border-white/10 px-3 py-1.5 text-xs text-white/60"
            >
              {facilityNames[facility.type] ?? facility.type}
              {facility.description ? ` · ${facility.description}` : ""}
            </span>
          ))}
        </div>
        <section className="mt-10" aria-labelledby="date-heading">
          <h2 id="date-heading" className="text-xl font-semibold">
            Select a date
          </h2>
          <DateSelector
            basePath={`/cinemas/${cinema.slug}`}
            dates={data.dateOptions}
            selectedDate={data.selectedDate}
            movie={movie}
            city={cinema.city.slug}
          />
        </section>
        <section className="mt-10 space-y-8" aria-labelledby="cinema-showtimes">
          <h2 id="cinema-showtimes" className="text-xl font-semibold">
            Showtimes
          </h2>
          {cinema.auditoriums.map((auditorium) => (
            <article
              key={auditorium.id}
              className="rounded-2xl border border-white/[.08] bg-[#171516] p-5"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h3 className="font-semibold">{auditorium.name}</h3>
                  <p className="mt-1 text-xs text-white/45">
                    {displayFormat(
                      auditorium.format,
                      auditorium.customFormatLabel,
                    )}{" "}
                    · {auditorium.showtimes.length} showtimes
                  </p>
                </div>
                {auditorium.isAccessible && (
                  <span className="text-[10px] text-[#8ed9c8]">
                    Accessible auditorium
                  </span>
                )}
              </div>
              <div className="mt-4 space-y-4">
                {auditorium.showtimes.map((showtime) => (
                  <div
                    key={showtime.id}
                    className="border-t border-white/[.08] pt-4"
                  >
                    <h4 className="mb-3 text-sm">
                      {movie ? (
                        showtime.movie?.title
                      ) : showtime.movie ? (
                        <Link
                          className="hover:text-[#ff7a7e]"
                          href={`/movies/${showtime.movie.slug}`}
                        >
                          {showtime.movie.title}
                        </Link>
                      ) : (
                        "Event"
                      )}
                      <span className="ml-2 text-xs text-white/40">
                        {showtime.movie?.runtimeMinutes
                          ? `${showtime.movie.runtimeMinutes} min`
                          : ""}
                        {showtime.movie?.certificate
                          ? ` · ${showtime.movie.certificate}`
                          : ""}
                      </span>
                    </h4>
                    <ShowtimeList
                      showtimes={[
                        {
                          ...showtime,
                          auditorium: {
                            ...auditorium,
                            cinema: {
                              name: cinema.name,
                              slug: cinema.slug,
                              timezone: cinema.timezone,
                            },
                          },
                        },
                      ]}
                    />
                  </div>
                ))}
                {auditorium.showtimes.length === 0 && (
                  <p className="text-sm text-white/45">
                    No showtimes on this date.
                  </p>
                )}
              </div>
            </article>
          ))}
          {cinema.auditoriums.length === 0 && (
            <p className="rounded-xl border border-dashed border-white/10 px-4 py-6 text-sm text-white/45">
              No CineView movie showtimes on this date.
            </p>
          )}
        </section>
        <p className="mt-8 text-xs leading-5 text-white/40">
          Cinema facilities and schedules are managed in CineView. Inventory and
          price are local records, not TMDB data.
        </p>
      </div>
      <SiteFooter />
    </main>
  );
}

export default function CinemaDetailPage(props: PageProps<"/cinemas/[slug]">) {
  return (
    <Suspense
      fallback={
        <main
          className="min-h-screen bg-[#100f10] px-5 py-16 text-sm text-white/55"
          role="status"
        >
          Loading cinema details…
        </main>
      }
    >
      <CinemaDetailContent {...props} />
    </Suspense>
  );
}
