import Link from "next/link";
import { Suspense } from "react";
import { SiteHeader } from "@/components/navigation/site-header";
import { SiteFooter } from "@/features/discovery/components/site-footer";
import { DateSelector } from "@/features/movies/components/date-selector";
import { displayFormat } from "@/features/movies/lib/formats";
import { getCinemaDirectoryData } from "@/features/cinemas/lib/data";
import { formatDateLabel } from "@/features/movies/lib/dates";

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

function priceRange(values: bigint[], currency: string) {
  if (!values.length) return "Price unavailable";
  const min = values.reduce((a, b) => (a < b ? a : b));
  const max = values.reduce((a, b) => (a > b ? a : b));
  const fmt = (value: bigint) =>
    new Intl.NumberFormat("en", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(Number(value) / 100);
  return min === max ? fmt(min) : `${fmt(min)}–${fmt(max)}`;
}

async function CinemasContent({ searchParams }: PageProps<"/cinemas">) {
  const params = await searchParams;
  let data: Awaited<ReturnType<typeof getCinemaDirectoryData>> | null = null;
  try {
    data = await getCinemaDirectoryData(
      typeof params.city === "string" ? params.city : undefined,
      typeof params.date === "string" ? params.date : undefined,
    );
  } catch {
    /* display service error */
  }
  return (
    <main className="min-h-screen bg-[#100f10] text-white">
      <SiteHeader cities={data?.cities ?? []} selectedCity={data?.city?.slug} />
      <div className="mx-auto min-h-[65vh] max-w-[1440px] px-5 py-12 sm:px-8 lg:px-12">
        <Link href="/" className="text-xs text-white/45 hover:text-white">
          ← Home
        </Link>
        <p className="mt-8 text-[10px] font-semibold tracking-[.2em] text-[#f36c71] uppercase">
          Find your screen
        </p>
        <h1 className="mt-2 text-4xl font-semibold tracking-[-.05em] sm:text-5xl">
          Cinemas
        </h1>
        <p className="mt-3 text-sm text-white/50">
          CineView locations and local showtimes in{" "}
          {data?.city?.name ?? "your city"}.
        </p>
        {!data ? (
          <p role="alert" className="mt-10 text-sm text-[#ff9a9e]">
            Cinema directory is temporarily unavailable. Check the database and
            refresh.
          </p>
        ) : (
          <>
            <DateSelector
              basePath="/cinemas"
              dates={data.dateOptions}
              selectedDate={data.selectedDate}
              city={data.city?.slug}
            />
            <div className="mt-7 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {data.cinemas.map((cinema) => {
                const showtimes = cinema.auditoriums.flatMap(
                  ({ showtimes: items }) => items,
                );
                const prices = showtimes.map(
                  ({ basePriceMinor }) => basePriceMinor,
                );
                const currency = showtimes[0]?.currency ?? "SGD";
                return (
                  <article
                    key={cinema.id}
                    className="rounded-2xl border border-white/[.08] bg-[#171516] p-5"
                  >
                    <p className="text-[10px] tracking-[.18em] text-[#f36c71] uppercase">
                      {cinema.city.name}
                    </p>
                    <h2 className="mt-2 text-xl font-semibold">
                      <Link
                        href={`/cinemas/${cinema.slug}?date=${encodeURIComponent(data.selectedDate)}`}
                        className="hover:text-[#ff7a7e]"
                      >
                        {cinema.name}
                      </Link>
                    </h2>
                    <p className="mt-2 text-sm text-white/50">
                      {cinema.address}
                    </p>
                    <ul className="mt-4 flex flex-wrap gap-2">
                      {cinema.facilities.map((facility) => (
                        <li
                          key={facility.id}
                          className="rounded-full border border-white/10 px-2.5 py-1 text-[10px] text-white/55"
                        >
                          {facilityNames[facility.type] ?? facility.type}
                        </li>
                      ))}
                    </ul>
                    <div className="mt-5 flex items-end justify-between border-t border-white/[.08] pt-4">
                      <div>
                        <p className="text-[10px] text-white/40">
                          SHOWTIMES{" "}
                          {formatDateLabel(data.selectedDate).toUpperCase()}
                        </p>
                        <p className="mt-1 text-sm">
                          {showtimes.length} scheduled
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] text-white/40">
                          TICKET RANGE
                        </p>
                        <p className="mt-1 text-sm">
                          {priceRange(prices, currency)}
                        </p>
                      </div>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {[
                        ...new Set(
                          showtimes.map(
                            ({ format, customFormatLabel, auditorium }) =>
                              displayFormat(
                                format,
                                customFormatLabel ??
                                  auditorium.customFormatLabel,
                              ),
                          ),
                        ),
                      ].map((format) => (
                        <span
                          key={format}
                          className="rounded-md bg-white/[.06] px-2 py-1 text-[10px] text-white/60"
                        >
                          {format}
                        </span>
                      ))}
                    </div>
                  </article>
                );
              })}
            </div>
            {data.theatreListings.length > 0 && (
              <section
                className="mt-12"
                aria-labelledby="external-listings-title"
              >
                <p className="text-[10px] font-semibold tracking-[.18em] text-amber-200/80 uppercase">
                  Imported dated dataset · partial coverage
                </p>
                <h2
                  id="external-listings-title"
                  className="mt-2 text-2xl font-semibold"
                >
                  More cinemas in {data.city?.name}
                </h2>
                <p className="mt-2 max-w-3xl text-sm leading-6 text-white/50">
                  These source listings are dated{" "}
                  {formatDateLabel(data.selectedDate)}. Expired screenings are
                  hidden. Formats and times come from the supplied source;
                  prices, seat availability and auditorium numbers were not
                  provided, so these listings link out and cannot be booked
                  through CineView.
                </p>
                <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {data.theatreListings.map((theatre) => (
                    <article
                      key={theatre.id}
                      className="rounded-2xl border border-amber-200/15 bg-[#171516] p-5"
                    >
                      <p className="text-[10px] tracking-[.18em] text-amber-100/60 uppercase">
                        External listing · {theatre.coverage}
                      </p>
                      <h3 className="mt-2 text-lg font-semibold">
                        <Link
                          href={`/cinemas/listings/${theatre.city.slug}/${theatre.slug}?date=${encodeURIComponent(data.selectedDate)}`}
                          className="hover:text-[#ff7a7e]"
                        >
                          {theatre.name}
                        </Link>
                      </h3>
                      <p className="mt-1 text-xs text-white/40">
                        {theatre.showtimes.length} future screenings listed
                      </p>
                      {theatre.showtimes.length > 0 ? (
                        <ul className="mt-4 space-y-3">
                          {theatre.showtimes.slice(0, 4).map((showtime) => (
                            <li
                              key={showtime.id}
                              className="border-t border-white/[.07] pt-3"
                            >
                              <p className="text-sm">
                                {showtime.movie?.title ?? showtime.movieTitle}
                              </p>
                              <p className="mt-1 text-xs text-white/45">
                                {new Intl.DateTimeFormat("en", {
                                  hour: "numeric",
                                  minute: "2-digit",
                                  timeZone: theatre.city.timezone,
                                }).format(showtime.startsAt)}
                                {showtime.format ? ` · ${showtime.format}` : ""}
                                {showtime.language
                                  ? ` · ${showtime.language}`
                                  : ""}
                              </p>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-4 text-xs text-white/40">
                          No unexpired screenings in this dated dataset.
                        </p>
                      )}
                      <a
                        href={theatre.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-5 inline-flex text-xs text-[#ff9a9e] underline underline-offset-4"
                      >
                        Check source listing
                      </a>
                    </article>
                  ))}
                </div>
              </section>
            )}
            {data.cinemas.length === 0 && (
              <p className="mt-10 text-sm text-white/45">
                No cinemas are listed in this city yet.
              </p>
            )}
          </>
        )}
      </div>
      <SiteFooter />
    </main>
  );
}

export default function CinemasPage(props: PageProps<"/cinemas">) {
  return (
    <Suspense
      fallback={
        <main
          className="min-h-screen bg-[#100f10] px-5 py-16 text-sm text-white/55"
          role="status"
        >
          Loading cinemas…
        </main>
      }
    >
      <CinemasContent {...props} />
    </Suspense>
  );
}
