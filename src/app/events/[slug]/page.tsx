import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { SiteHeader } from "@/components/navigation/site-header";
import {
  cancelDemoAdmission,
  reserveDemoAdmission,
} from "@/app/events/actions";
import { prisma } from "@/server/db/client";
import { getCurrentUser } from "@/server/auth/users";
import { canCancelAtShowtime } from "@/server/services/cancellation-policy";

async function Detail({ params, searchParams }: PageProps<"/events/[slug]">) {
  await connection();
  const [{ slug }, q, user] = await Promise.all([
    params,
    searchParams,
    getCurrentUser().catch(() => null),
  ]);
  const event = await prisma.event.findUnique({
    where: { slug, status: "PUBLISHED" },
    include: {
      eventVenue: { include: { city: true } },
      occurrences: {
        where: { startsAt: { gte: new Date() } },
        orderBy: { startsAt: "asc" },
      },
      showtimes: {
        where: { status: "SCHEDULED", startsAt: { gte: new Date() } },
        include: { auditorium: true },
        orderBy: { startsAt: "asc" },
      },
    },
  });
  if (!event) notFound();
  const [cities, order] = await Promise.all([
    prisma.city.findMany({
      where: { isActive: true },
      select: { id: true, name: true, slug: true },
    }),
    typeof q.order === "string" && user
      ? prisma.eventTicketOrder.findFirst({
          where: {
            reference: q.order,
            userId: user.id,
            occurrence: { eventId: event.id },
          },
          include: {
            tickets: true,
            occurrence: { select: { startsAt: true } },
          },
        })
      : null,
  ]);
  return (
    <main className="min-h-screen bg-[#100f10] text-white">
      <SiteHeader cities={cities} selectedCity={event.eventVenue.city.slug} />
      <article className="mx-auto max-w-4xl px-5 py-14">
        <Link href="/events" className="text-xs text-white/45">
          ← Events
        </Link>
        <p className="mt-8 text-xs tracking-[.2em] text-[#f36c71] uppercase">
          {event.category.replaceAll("_", " ")}
        </p>
        <h1 className="mt-2 text-4xl font-semibold">{event.title}</h1>
        <p className="mt-4 text-white/60">{event.description}</p>
        <p className="mt-5 text-sm text-white/50">
          {event.eventVenue.name} · {event.eventVenue.city.name} ·{" "}
          {event.eventVenue.address}
        </p>
        {order && (
          <div className="mt-6 rounded-2xl border border-amber-200/20 bg-amber-100/5 p-5">
            <p className="font-semibold">Demo reservation {order.reference}</p>
            <p className="mt-1 text-sm text-amber-100">
              No payment was taken. This is a development demo reservation.
            </p>
            <p className="mt-2 text-xs">
              {order.status === "DEMO_CONFIRMED"
                ? order.tickets.map((t) => t.ticketCode).join(" · ")
                : "Reservation cancelled; ticket codes are inactive."}
            </p>
            {order.status === "DEMO_CONFIRMED" &&
              canCancelAtShowtime(order.occurrence.startsAt) && (
                <form action={cancelDemoAdmission} className="mt-4">
                  <input type="hidden" name="orderId" value={order.id} />
                  <button className="rounded-full border border-white/20 px-4 py-2 text-xs">
                    Cancel demo reservation
                  </button>
                  <p className="mt-2 text-[10px] text-white/40">
                    Cancellation cutoff:{" "}
                    {process.env.BOOKING_CANCEL_CUTOFF_MINUTES ?? "120"} minutes
                    before start.
                  </p>
                </form>
              )}
          </div>
        )}
        <h2 className="mt-10 text-xl font-semibold">Available experiences</h2>
        {event.occurrences.length > 0 && (
          <section className="mt-4 grid gap-3">
            {event.occurrences.map((o) => (
              <div
                key={o.id}
                className="rounded-2xl border border-white/10 p-5"
              >
                <p>
                  {new Intl.DateTimeFormat("en", {
                    dateStyle: "full",
                    timeStyle: "short",
                    timeZone: event.eventVenue.timezone,
                  }).format(o.startsAt)}
                </p>
                <p className="mt-1 text-xs text-white/50">
                  General admission · {Math.max(0, o.capacity - o.soldCount)}{" "}
                  places · {o.currency}{" "}
                  {(Number(o.priceMinor) / 100).toFixed(2)} per place
                </p>
                {Math.max(0, o.capacity - o.soldCount) > 0 ? (
                  <form
                    action={reserveDemoAdmission}
                    className="mt-4 flex flex-wrap items-end gap-3"
                  >
                    <input type="hidden" name="occurrenceId" value={o.id} />
                    <label className="text-xs">
                      Places
                      <select
                        name="quantity"
                        className="mt-1 block rounded-lg bg-[#191b22] p-2"
                      >
                        {Array.from(
                          { length: Math.min(8, o.capacity - o.soldCount) },
                          (_, i) => (
                            <option key={i + 1}>{i + 1}</option>
                          ),
                        )}
                      </select>
                    </label>
                    <button className="rounded-full bg-[#ed3b43] px-4 py-2 text-sm">
                      Reserve demo places · no charge
                    </button>
                  </form>
                ) : (
                  <p className="mt-3 text-sm text-white/50">Sold out.</p>
                )}
                <p className="mt-2 text-[10px] text-amber-200/70">
                  DEMO FLOW · No payment provider is connected for general
                  admission.
                </p>
              </div>
            ))}
          </section>
        )}
        {event.showtimes.length > 0 && (
          <section className="mt-4 grid gap-3">
            {event.showtimes.map((s) => (
              <div
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 p-5"
              >
                <span>
                  {new Intl.DateTimeFormat("en", {
                    dateStyle: "medium",
                    timeStyle: "short",
                    timeZone: event.eventVenue.timezone,
                  }).format(s.startsAt)}{" "}
                  · {s.auditorium.name} · Assigned seating
                </span>
                <Link
                  className="rounded-full bg-[#ed3b43] px-4 py-2 text-sm"
                  href={`/booking?showtimeId=${s.id}`}
                >
                  Choose seats
                </Link>
              </div>
            ))}
          </section>
        )}
        {!event.occurrences.length && !event.showtimes.length && (
          <p className="mt-4 rounded-2xl border border-dashed border-white/15 p-5 text-white/50">
            No scheduled sessions are currently on sale.
          </p>
        )}
      </article>
    </main>
  );
}
export default function EventPage(p: PageProps<"/events/[slug]">) {
  return (
    <Suspense
      fallback={
        <main role="status" className="p-10 text-white/50">
          Loading event…
        </main>
      }
    >
      <Detail {...p} />
    </Suspense>
  );
}
