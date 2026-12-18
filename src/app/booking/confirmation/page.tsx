import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { CheckCircle2 } from "lucide-react";
import { requireAuth } from "@/server/auth/authorization";
import { getConfirmedBooking } from "@/server/services/payments";
import { getBookingEmailStatus } from "@/server/services/account";

function money(amountMinor: bigint, currency: string) {
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(Number(amountMinor) / 100);
}

async function ConfirmationContent({
  searchParams,
}: PageProps<"/booking/confirmation">) {
  await connection();
  const user = await requireAuth("/bookings");
  const params = await searchParams;
  const paymentId =
    typeof params.paymentId === "string" ? params.paymentId : "";
  const payment = paymentId
    ? await getConfirmedBooking(user.id, paymentId)
    : null;
  if (!payment) {
    return (
      <main className="mx-auto min-h-screen max-w-2xl bg-[#100f10] px-5 py-24 text-white sm:px-8">
        <h1 className="text-3xl font-semibold">Confirmation is processing</h1>
        <p className="mt-3 text-sm leading-6 text-white/55">
          The payment provider has not yet confirmed this booking. Refresh
          shortly or check your bookings. No ticket is issued until payment is
          verified.
        </p>
        <Link
          href="/bookings"
          className="mt-6 inline-flex rounded-full border border-white/20 px-5 py-3 text-sm"
        >
          My bookings
        </Link>
      </main>
    );
  }
  const { booking } = payment;
  const emailStatus = await getBookingEmailStatus(booking.id);
  return (
    <main className="min-h-screen bg-[#100f10] px-5 py-16 text-white sm:px-8">
      <section className="mx-auto max-w-2xl rounded-3xl border border-emerald-300/20 bg-[#171516] p-6 sm:p-9">
        <CheckCircle2 aria-hidden="true" className="size-12 text-emerald-300" />
        <p className="mt-5 text-[10px] font-semibold tracking-[.2em] text-emerald-200 uppercase">
          Booking confirmed
        </p>
        <h1 className="mt-2 text-3xl font-semibold">You’re all set</h1>
        <p className="mt-2 text-sm text-white/55">
          {booking.showtime.movie?.title ??
            booking.showtime.event?.title ??
            "Cinema event"}{" "}
          ·{" "}
          {booking.showtime.auditorium.cinema?.name ??
            booking.showtime.auditorium.eventVenue?.name ??
            "Venue"}
        </p>
        <div className="mt-6 rounded-xl border border-white/10 p-4">
          <p className="text-xs text-white/45">Booking reference</p>
          <p className="mt-1 font-mono text-lg">{booking.bookingReference}</p>
          <p className="mt-3 text-sm text-white/65">
            Total paid · {money(booking.totalMinor, booking.currency)}
          </p>
        </div>
        <h2 className="mt-7 font-semibold">Your tickets</h2>
        <ul className="mt-3 divide-y divide-white/[.08]">
          {booking.items.map((item) => (
            <li
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-3 py-4 text-sm"
            >
              <span>
                {item.seatCodeSnapshot} · {item.categoryNameSnapshot}
              </span>
              {item.ticket ? (
                <Link
                  href={`/tickets/${encodeURIComponent(item.ticket.id)}`}
                  className="rounded-full bg-[#ed3b43] px-4 py-2 text-xs font-semibold"
                >
                  Open {item.ticket.ticketCode}
                </Link>
              ) : (
                <span className="font-mono text-xs text-amber-200">
                  Ticket pending
                </span>
              )}
            </li>
          ))}
        </ul>
        {booking.foodOrders.flatMap((order) => order.items).length > 0 && (
          <p className="mt-4 text-sm text-white/60">
            Concessions are ready for cinema pickup. Keep your booking reference
            handy.
          </p>
        )}
        <p className="mt-4 text-xs text-white/45">
          Confirmation email: {emailStatus.toLowerCase()}
        </p>
        <Link
          href="/bookings"
          className="mt-7 inline-flex rounded-full bg-[#ed3b43] px-6 py-3 text-sm font-semibold"
        >
          View my bookings
        </Link>
      </section>
    </main>
  );
}

export default function BookingConfirmationPage(
  props: PageProps<"/booking/confirmation">,
) {
  return (
    <Suspense
      fallback={
        <main
          className="min-h-screen bg-[#100f10] p-8 text-sm text-white/55"
          role="status"
        >
          Checking payment status…
        </main>
      }
    >
      <ConfirmationContent {...props} />
    </Suspense>
  );
}
