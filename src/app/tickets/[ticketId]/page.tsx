import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import QRCode from "qrcode";
import { requireAuth } from "@/server/auth/authorization";
import { getTicketPdfData } from "@/server/services/tickets";
import { TicketAccessError } from "@/server/services/tickets";
import { PrintTicketButton } from "@/features/account/components/print-ticket-button";

function money(amountMinor: string, currency: string) {
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(Number(amountMinor) / 100);
}

async function TicketContent({ params }: PageProps<"/tickets/[ticketId]">) {
  await connection();
  const user = await requireAuth("/bookings");
  const { ticketId } = await params;
  let ticket;
  try {
    ticket = await getTicketPdfData(user.id, ticketId);
  } catch (error) {
    if (error instanceof TicketAccessError && error.status === 404) {
      return (
        <main className="mx-auto min-h-screen max-w-2xl px-5 py-20 text-white">
          <h1 className="text-3xl font-semibold">Ticket unavailable</h1>
          <p className="mt-3 text-sm text-white/55">
            This ticket was not found for your account, or it is no longer
            valid.
          </p>
          <Link
            href="/bookings"
            className="mt-6 inline-block text-sm text-[#ff777c]"
          >
            Return to my bookings
          </Link>
        </main>
      );
    }
    throw error;
  }
  const qrDataUrl = await QRCode.toDataURL(ticket.qrToken, {
    errorCorrectionLevel: "H",
    margin: 2,
    width: 320,
  });
  const when = new Intl.DateTimeFormat("en", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: ticket.timezone,
  }).format(ticket.dateTime);
  const statusLabel = ticket.admittedAt
    ? "Already admitted"
    : ticket.revokedAt
      ? "Ticket cancelled"
      : "Valid for one admission";

  return (
    <main className="min-h-screen bg-[#100f10] px-5 py-12 text-white sm:px-8 print:bg-white print:p-0 print:text-black">
      <article className="mx-auto max-w-3xl rounded-3xl border border-white/10 bg-[#171516] p-6 sm:p-9 print:max-w-none print:rounded-none print:border-0 print:bg-white">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div>
            <p className="text-[10px] font-semibold tracking-[.2em] text-[#f36c71] uppercase print:text-red-700">
              CineView 3D · Digital ticket
            </p>
            <h1 className="mt-2 text-3xl font-semibold">{ticket.movieTitle}</h1>
            <p className="mt-2 text-sm text-white/55 print:text-gray-600">
              {ticket.cinemaName} · {ticket.auditoriumName}
            </p>
          </div>
          {ticket.posterPath && (
            <Image
              src={ticket.posterPath}
              alt={`${ticket.movieTitle} poster`}
              width={84}
              height={122}
              unoptimized
              className="rounded-xl object-cover"
            />
          )}
        </div>

        <dl className="mt-8 grid gap-x-8 gap-y-5 border-y border-white/10 py-6 text-sm sm:grid-cols-2 print:border-gray-300">
          <div>
            <dt className="text-xs text-white/40 print:text-gray-500">
              Date and showtime
            </dt>
            <dd className="mt-1">{when}</dd>
          </div>
          <div>
            <dt className="text-xs text-white/40 print:text-gray-500">
              Projection format
            </dt>
            <dd className="mt-1">{ticket.projectionFormat}</dd>
          </div>
          <div>
            <dt className="text-xs text-white/40 print:text-gray-500">Seat</dt>
            <dd className="mt-1 font-semibold">{ticket.seats.join(", ")}</dd>
          </div>
          <div>
            <dt className="text-xs text-white/40 print:text-gray-500">
              Booking reference
            </dt>
            <dd className="mt-1 font-mono">{ticket.bookingReference}</dd>
          </div>
        </dl>

        <div className="mt-6 grid gap-6 sm:grid-cols-[1fr_auto]">
          <div>
            <h2 className="font-semibold">Food order</h2>
            {ticket.foodItems.length ? (
              <ul className="mt-2 space-y-1 text-sm text-white/65 print:text-gray-700">
                {ticket.foodItems.map((item, index) => (
                  <li key={`${item.name}-${index}`}>
                    {item.quantity} × {item.name}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-white/45 print:text-gray-600">
                No food or beverages on this booking.
              </p>
            )}
            <p className="mt-6 text-xs text-white/40 print:text-gray-500">
              Amount paid
            </p>
            <p className="mt-1 text-xl font-semibold">
              {money(ticket.amountPaidMinor, ticket.currency)}
            </p>
            <p className="mt-1 text-xs text-white/45 print:text-gray-600">
              Payment status: {ticket.paymentStatus}
            </p>
            {ticket.refunds.length > 0 && (
              <div className="mt-4 text-xs text-white/55 print:text-gray-600">
                Refunds:{" "}
                {ticket.refunds
                  .map(
                    (refund) =>
                      `${refund.status} · ${money(refund.amountMinor, refund.currency)}`,
                  )
                  .join("; ")}
              </div>
            )}
            <p className="mt-4 text-xs text-white/45 print:text-gray-600">
              {statusLabel}
            </p>
          </div>
          <figure className="w-fit rounded-2xl bg-white p-3 text-center">
            <Image
              src={qrDataUrl}
              alt="Secure one-time ticket admission QR code"
              width={168}
              height={168}
              unoptimized
            />
            <figcaption className="mt-2 max-w-44 text-[10px] text-gray-600">
              One admission only. Do not share this code.
            </figcaption>
          </figure>
        </div>

        <div className="mt-8 flex flex-wrap gap-3 print:hidden">
          <a
            href={`/api/tickets/${encodeURIComponent(ticket.ticketId)}/pdf`}
            className="rounded-full bg-[#ed3b43] px-5 py-2.5 text-sm font-semibold"
          >
            Download PDF ticket
          </a>
          <PrintTicketButton />
          <Link
            href={`/bookings/${encodeURIComponent(ticket.bookingId)}`}
            className="rounded-full border border-white/15 px-5 py-2.5 text-sm"
          >
            Booking details
          </Link>
        </div>
        <p className="mt-6 text-[11px] leading-5 text-white/35 print:text-gray-500">
          This QR token is verified by CineView staff. A successful scan admits
          this ticket once; subsequent scans are rejected.
        </p>
      </article>
    </main>
  );
}

export default function TicketPage(props: PageProps<"/tickets/[ticketId]">) {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen p-8 text-sm text-white/55" role="status">
          Loading ticket…
        </main>
      }
    >
      <TicketContent {...props} />
    </Suspense>
  );
}
