import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { SiteHeader } from "@/components/navigation/site-header";
import { SiteFooter } from "@/features/discovery/components/site-footer";
import { displayFormat } from "@/features/movies/lib/formats";
import { SeatBookingExperience } from "@/features/booking/components/seat-booking-experience";
import { prisma } from "@/server/db/client";
import { getSeatMapData } from "@/server/services/seat-map";

function money(amount: bigint, currency: string) {
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(Number(amount) / 100);
}

async function BookingPreviewContent({ searchParams }: PageProps<"/booking">) {
  const params = await searchParams;
  await connection();
  const showtimeId =
    typeof params.showtimeId === "string" ? params.showtimeId : "";
  const [showtime, cities, seatMapData] = await Promise.all([
    showtimeId
      ? prisma.showtime.findFirst({
          where: { id: showtimeId, status: "SCHEDULED" },
          include: {
            movie: true,
            language: true,
            auditorium: {
              include: {
                cinema: { include: { city: true } },
                eventVenue: { include: { city: true } },
              },
            },
          },
        })
      : null,
    prisma.city.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, slug: true },
    }),
    showtimeId ? getSeatMapData(showtimeId) : null,
  ]);
  return (
    <main className="min-h-screen bg-[#100f10] text-white">
      <SiteHeader
        cities={cities}
        selectedCity={
          showtime?.auditorium.cinema?.city.slug ??
          showtime?.auditorium.eventVenue?.city.slug
        }
      />
      <div className="mx-auto min-h-[65vh] max-w-3xl px-5 py-16 sm:px-8">
        <Link
          href={showtime?.movie ? `/movies/${showtime.movie.slug}` : "/movies"}
          className="text-xs text-white/45 hover:text-white"
        >
          ← Back to movie
        </Link>
        <p className="mt-8 text-[10px] font-semibold tracking-[.2em] text-[#f36c71] uppercase">
          Booking preview
        </p>
        {showtime ? (
          <>
            <h1 className="mt-2 text-4xl font-semibold tracking-[-.05em]">
              {showtime.movie?.title ?? "Selected event"}
            </h1>
            <div className="mt-7 rounded-2xl border border-white/[.08] bg-[#171516] p-5">
              <p className="text-lg font-medium">
                {showtime.auditorium.cinema?.name ??
                  showtime.auditorium.eventVenue?.name ??
                  "Event venue"}
              </p>
              <p className="mt-1 text-sm text-white/50">
                {showtime.auditorium.cinema?.address ??
                  showtime.auditorium.eventVenue?.address}
              </p>
              <dl className="mt-6 grid gap-4 border-t border-white/[.08] pt-5 sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-white/40">Date and time</dt>
                  <dd className="mt-1 text-sm">
                    {new Intl.DateTimeFormat("en", {
                      dateStyle: "full",
                      timeStyle: "short",
                      timeZone:
                        showtime.auditorium.cinema?.timezone ??
                        showtime.auditorium.eventVenue?.timezone,
                    }).format(showtime.startsAt)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-white/40">Auditorium</dt>
                  <dd className="mt-1 text-sm">
                    {showtime.auditorium.name} ·{" "}
                    {displayFormat(
                      showtime.format,
                      showtime.customFormatLabel ??
                        showtime.auditorium.customFormatLabel,
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-white/40">Language</dt>
                  <dd className="mt-1 text-sm">
                    {showtime.language?.englishName ?? "As listed"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-white/40">Starting price</dt>
                  <dd className="mt-1 text-sm">
                    {money(showtime.basePriceMinor, showtime.currency)}
                  </dd>
                </div>
              </dl>
            </div>
            {seatMapData ? (
              <SeatBookingExperience data={seatMapData} />
            ) : (
              <p
                role="alert"
                className="mt-5 rounded-xl border border-amber-300/20 bg-amber-300/[.05] p-4 text-sm leading-6 text-amber-100/80"
              >
                Seat layout is temporarily unavailable. Refresh this page or
                choose another scheduled showtime.
              </p>
            )}
            <p className="mt-5 rounded-xl border border-[#ed3b43]/25 bg-[#ed3b43]/[.06] p-4 text-sm leading-6 text-white/65">
              Seat selection alone does not reserve seats. Continue only after
              CineView confirms a server-owned hold. Payment must be verified
              before a booking or ticket is confirmed.
            </p>
            <Link
              href={
                showtime.movie ? `/movies/${showtime.movie.slug}` : "/cinemas"
              }
              className="mt-5 inline-flex rounded-full border border-white/15 px-5 py-2.5 text-sm hover:border-white/30"
            >
              Choose another showtime
            </Link>
          </>
        ) : (
          <div className="mt-8 rounded-2xl border border-white/[.08] bg-[#171516] p-6">
            <h1 className="text-2xl font-semibold">Showtime unavailable</h1>
            <p className="mt-2 text-sm text-white/50">
              This showtime is missing, cancelled, or no longer scheduled.
              Browse current CineView showtimes to choose another.
            </p>
            <Link
              href="/movies"
              className="mt-5 inline-flex rounded-full bg-[#ed3b43] px-5 py-2.5 text-sm font-semibold"
            >
              Explore movies
            </Link>
          </div>
        )}
      </div>
      <SiteFooter />
    </main>
  );
}

export default function BookingPreviewPage(props: PageProps<"/booking">) {
  return (
    <Suspense
      fallback={
        <main
          className="min-h-screen bg-[#100f10] px-5 py-16 text-sm text-white/55"
          role="status"
        >
          Loading showtime…
        </main>
      }
    >
      <BookingPreviewContent {...props} />
    </Suspense>
  );
}
