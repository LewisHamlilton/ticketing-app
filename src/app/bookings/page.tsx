import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { requireAuth } from "@/server/auth/authorization";
import { getUserBookingHistory } from "@/server/services/account";

function formatTime(date: Date, zone: string) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: zone,
  }).format(date);
}
async function BookingsContent() {
  await connection();
  const user = await requireAuth("/bookings");
  const { upcoming, previous } = await getUserBookingHistory(user.id);
  const render = (rows: typeof upcoming, empty: string) =>
    rows.length ? (
      <div className="mt-5 grid gap-4">
        {rows.map((booking) => {
          const title =
            booking.showtime.movie?.title ??
            booking.showtime.event?.title ??
            "Cinema event";
          const poster = booking.showtime.movie?.posterPath;
          const venue =
            booking.showtime.auditorium.cinema?.name ??
            booking.showtime.auditorium.eventVenue?.name ??
            "Venue";
          const zone =
            booking.showtime.auditorium.cinema?.timezone ??
            booking.showtime.auditorium.eventVenue?.timezone ??
            "UTC";
          const seats = booking.items
            .map((item) => item.seatCodeSnapshot)
            .join(", ");
          const refunds = booking.payments.flatMap((p) => p.refunds);
          return (
            <Link
              key={booking.id}
              href={`/bookings/${encodeURIComponent(booking.id)}`}
              className="flex gap-4 rounded-2xl border border-white/10 bg-[#171516] p-4 transition hover:border-white/25"
            >
              {poster ? (
                <Image
                  src={poster}
                  alt={`${title} poster`}
                  width={68}
                  height={98}
                  unoptimized
                  className="rounded-lg object-cover"
                />
              ) : (
                <div
                  className="h-[98px] w-[68px] rounded-lg bg-white/5"
                  aria-hidden="true"
                />
              )}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-semibold">{title}</h3>
                  <span className="rounded-full bg-white/10 px-2.5 py-1 text-[10px]">
                    {booking.status}
                  </span>
                </div>
                <p className="mt-1 text-sm text-white/60">
                  {venue} · {booking.showtime.auditorium.name}
                </p>
                <p className="mt-1 text-xs text-white/50">
                  {formatTime(booking.showtime.startsAt, zone)} ·{" "}
                  {seats || "No active seats"}
                </p>
                {refunds.length > 0 && (
                  <p className="mt-2 text-xs text-amber-200">
                    Refund{" "}
                    {refunds
                      .map((refund) => refund.status.toLowerCase())
                      .join(", ")}
                  </p>
                )}
                <p className="mt-2 font-mono text-[10px] text-white/35">
                  {booking.bookingReference}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    ) : (
      <p className="mt-4 rounded-2xl border border-dashed border-white/10 p-5 text-sm text-white/50">
        {empty}
      </p>
    );
  return (
    <main className="min-h-screen bg-[#100f10] px-5 py-14 text-white sm:px-8">
      <div className="mx-auto max-w-4xl">
        <p className="text-[10px] font-semibold tracking-[.2em] text-[#f36c71] uppercase">
          Your CineView
        </p>
        <h1 className="mt-2 text-4xl font-semibold">My dashboard</h1>
        <nav className="mt-5 flex flex-wrap gap-3 text-sm">
          <Link
            className="rounded-full border border-white/15 px-4 py-2"
            href="/favourites"
          >
            Favourite movies
          </Link>
          <Link
            className="rounded-full border border-white/15 px-4 py-2"
            href="/preferences"
          >
            Preferences
          </Link>
        </nav>
        <section className="mt-10">
          <h2 className="text-xl font-semibold">Upcoming bookings</h2>
          {render(
            upcoming,
            "No upcoming bookings yet. Choose a movie and showtime to get started.",
          )}
        </section>
        <section className="mt-10">
          <h2 className="text-xl font-semibold">Previous bookings</h2>
          {render(
            previous,
            "Your past bookings and refund updates will appear here.",
          )}
        </section>
      </div>
    </main>
  );
}
export default function BookingsPage() {
  return (
    <Suspense
      fallback={
        <main
          className="min-h-screen px-5 py-16 text-sm text-white/55"
          role="status"
        >
          Loading your dashboard…
        </main>
      }
    >
      <BookingsContent />
    </Suspense>
  );
}
