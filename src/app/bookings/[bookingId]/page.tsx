import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { requireBookingOwner } from "@/server/auth/authorization";
import { BookingActions } from "@/features/account/components/booking-actions";
import { canCancelAtShowtime } from "@/server/services/cancellations";
import {
  getBookingEmailStatus,
  getBookingForOwner,
} from "@/server/services/account";

function money(value: bigint, currency: string) {
  return new Intl.NumberFormat("en", { style: "currency", currency }).format(
    Number(value) / 100,
  );
}
async function BookingDetailContent({
  params,
}: PageProps<"/bookings/[bookingId]">) {
  await connection();
  const { bookingId } = await params;
  const user = await requireBookingOwner(bookingId);
  const booking = await getBookingForOwner(user.id, bookingId);
  if (!booking) notFound();
  const title =
    booking.showtime.movie?.title ??
    booking.showtime.event?.title ??
    "Cinema event";
  const venue =
    booking.showtime.auditorium.cinema?.name ??
    booking.showtime.auditorium.eventVenue?.name ??
    "Venue";
  const zone =
    booking.showtime.auditorium.cinema?.timezone ??
    booking.showtime.auditorium.eventVenue?.timezone ??
    "UTC";
  const canCancel =
    booking.status === "CONFIRMED" &&
    canCancelAtShowtime(booking.showtime.startsAt);
  const emailStatus = await getBookingEmailStatus(booking.id);
  const refunds = booking.payments.flatMap((payment) => payment.refunds);
  return (
    <main className="min-h-screen bg-[#100f10] px-5 py-12 text-white sm:px-8">
      <article className="mx-auto max-w-3xl rounded-3xl border border-white/10 bg-[#171516] p-6 sm:p-9">
        <Link
          href="/bookings"
          className="text-xs text-white/45 hover:text-white"
        >
          ← My dashboard
        </Link>
        <div className="mt-6 flex gap-4">
          {booking.showtime.movie?.posterPath && (
            <Image
              src={booking.showtime.movie.posterPath}
              alt={`${title} poster`}
              width={76}
              height={112}
              unoptimized
              className="rounded-xl object-cover"
            />
          )}
          <div>
            <p className="text-[10px] tracking-[.18em] text-[#f36c71] uppercase">
              {booking.status}
            </p>
            <h1 className="mt-1 text-3xl font-semibold">{title}</h1>
            <p className="mt-2 text-sm text-white/55">
              {venue} · {booking.showtime.auditorium.name}
            </p>
          </div>
        </div>
        <dl className="mt-7 grid gap-4 border-y border-white/10 py-6 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-white/40">Date and time</dt>
            <dd className="mt-1">
              {new Intl.DateTimeFormat("en", {
                dateStyle: "full",
                timeStyle: "short",
                timeZone: zone,
              }).format(booking.showtime.startsAt)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-white/40">Booking reference</dt>
            <dd className="mt-1 font-mono">{booking.bookingReference}</dd>
          </div>
          <div>
            <dt className="text-xs text-white/40">Seats</dt>
            <dd className="mt-1">
              {booking.items.map((item) => item.seatCodeSnapshot).join(", ") ||
                "No active seats"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-white/40">Projection format</dt>
            <dd className="mt-1">
              {booking.showtime.customFormatLabel ?? booking.showtime.format}
            </dd>
          </div>
        </dl>
        <div className="mt-6">
          <h2 className="font-semibold">Digital tickets</h2>
          {booking.status === "CONFIRMED" && booking.items.length ? (
            <ul className="mt-3 grid gap-2">
              {booking.items.map((item) =>
                item.ticket && !item.ticket.revokedAt ? (
                  <li
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 p-3 text-sm"
                  >
                    <span>
                      {item.seatCodeSnapshot} · {item.ticket.ticketCode}
                    </span>
                    <Link
                      href={`/tickets/${encodeURIComponent(item.ticket.id)}`}
                      className="rounded-full bg-[#ed3b43] px-4 py-2 text-xs font-semibold"
                    >
                      Open ticket
                    </Link>
                  </li>
                ) : (
                  <li key={item.id} className="text-sm text-white/45">
                    {item.seatCodeSnapshot} · Ticket revoked
                  </li>
                ),
              )}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-white/50">
              Tickets are unavailable for this booking.
            </p>
          )}
        </div>
        <div className="mt-6">
          <h2 className="font-semibold">Food order</h2>
          {booking.foodOrders.some((order) => order.items.length) ? (
            booking.foodOrders
              .flatMap((order) => order.items)
              .map((item) => (
                <p key={item.id} className="mt-1 text-sm text-white/60">
                  {item.quantity} × {item.nameSnapshot}
                </p>
              ))
          ) : (
            <p className="mt-1 text-sm text-white/45">No food or beverages.</p>
          )}
        </div>
        <div className="mt-7 rounded-xl bg-white/[.04] p-4">
          <p className="text-xs text-white/45">Amount paid</p>
          <p className="mt-1 text-xl font-semibold">
            {money(booking.totalMinor, booking.currency)}
          </p>
          <p className="mt-2 text-xs text-white/45">
            Confirmation email: {emailStatus.toLowerCase()}
          </p>
          {refunds.length > 0 && (
            <div className="mt-3 text-xs text-amber-200">
              Refunds:{" "}
              {refunds
                .map(
                  (refund) =>
                    `${refund.status} · ${money(refund.amountMinor, refund.currency)}`,
                )
                .join("; ")}
            </div>
          )}
        </div>
        {booking.status === "CONFIRMED" && (
          <BookingActions
            bookingId={booking.id}
            canCancel={canCancel}
            emailStatus={emailStatus}
          />
        )}
        {booking.status === "CONFIRMED" && !canCancel && (
          <p className="mt-3 text-xs text-white/40">
            The cancellation window may have closed. Cancellation availability
            is checked again on the server.
          </p>
        )}
      </article>
    </main>
  );
}
export default function BookingDetailPage(
  props: PageProps<"/bookings/[bookingId]">,
) {
  return (
    <Suspense
      fallback={
        <main
          className="min-h-screen px-5 py-16 text-sm text-white/55"
          role="status"
        >
          Loading booking details…
        </main>
      }
    >
      <BookingDetailContent {...props} />
    </Suspense>
  );
}
