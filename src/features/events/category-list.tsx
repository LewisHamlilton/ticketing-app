import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { prisma } from "@/server/db/client";
import { SiteHeader } from "@/components/navigation/site-header";

const labels: Record<string, string> = {
  CONCERT: "Concerts",
  COMEDY: "Comedy shows",
  SPORTS: "Sports events",
  THEATRE: "Theatre and plays",
  WORKSHOP: "Workshops and activities",
};
const categories: Record<string, string[]> = {
  CONCERT: ["CONCERT", "LIVE_MUSIC"],
  COMEDY: ["COMEDY"],
  SPORTS: ["SPORTS"],
  THEATRE: ["THEATRE", "PLAY"],
  WORKSHOP: ["WORKSHOP", "ACTIVITY"],
};
async function EventCategoryContent({
  category,
  searchParams,
}: {
  category: string;
  searchParams: Promise<{ city?: string | string[] }>;
}) {
  await connection();
  const query = await searchParams;
  const citySlug = typeof query.city === "string" ? query.city : "singapore";
  const city = await prisma.city.findUnique({ where: { slug: citySlug } });
  const [cities, events] = await Promise.all([
    prisma.city.findMany({
      where: { isActive: true },
      select: { id: true, name: true, slug: true },
    }),
    prisma.event.findMany({
      where: {
        status: "PUBLISHED",
        category: { in: categories[category] ?? [category] },
        OR: [
          {
            occurrences: {
              some: {
                startsAt: { gte: new Date() },
                ...(city ? { venue: { cityId: city.id } } : {}),
              },
            },
          },
          {
            showtimes: {
              some: {
                status: "SCHEDULED",
                startsAt: { gte: new Date() },
                ...(city
                  ? { auditorium: { eventVenue: { cityId: city.id } } }
                  : {}),
              },
            },
          },
        ],
      },
      include: {
        eventVenue: { include: { city: true } },
        occurrences: {
          where: { startsAt: { gte: new Date() } },
          orderBy: { startsAt: "asc" },
          take: 1,
        },
        showtimes: {
          where: { status: "SCHEDULED", startsAt: { gte: new Date() } },
          orderBy: { startsAt: "asc" },
          take: 1,
        },
      },
      orderBy: { startsAt: "asc" },
      take: 30,
    }),
  ]);
  return (
    <main className="min-h-screen bg-[#100f10] text-white">
      <SiteHeader cities={cities} selectedCity={city?.slug} />
      <section className="mx-auto max-w-7xl px-5 py-14">
        <p className="text-[10px] tracking-[.2em] text-[#f36c71] uppercase">
          Discover experiences
        </p>
        <h1 className="mt-2 text-4xl font-semibold">
          {labels[category] ?? "Experiences"}
        </h1>
        <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {events.map((e) => (
            <Link
              key={e.id}
              href={`/events/${e.slug}`}
              className="rounded-2xl border border-white/10 bg-white/[.03] p-5 transition hover:border-[#ed3b43]/50"
            >
              <span className="text-[10px] tracking-widest text-[#ff8186] uppercase">
                {e.category}
              </span>
              <h2 className="mt-2 text-xl font-semibold">{e.title}</h2>
              <p className="mt-2 text-sm text-white/55">
                {e.eventVenue.name} · {e.eventVenue.city.name}
              </p>
              <p className="mt-3 text-xs text-white/45">
                {(e.occurrences[0]?.startsAt ??
                e.showtimes[0]?.startsAt ??
                e.startsAt)
                  ? new Intl.DateTimeFormat("en-SG", {
                      dateStyle: "medium",
                      timeStyle: "short",
                      timeZone: e.eventVenue.timezone,
                    }).format(
                      (e.occurrences[0]?.startsAt ??
                        e.showtimes[0]?.startsAt ??
                        e.startsAt)!,
                    )
                  : "Date TBA"}
              </p>
              <span className="mt-4 inline-block text-sm text-[#ff8186]">
                View event →
              </span>
            </Link>
          ))}
        </div>
        {events.length === 0 && (
          <p className="mt-8 rounded-xl border border-dashed border-white/15 p-8 text-sm text-white/50">
            No published events in this category yet.
          </p>
        )}
      </section>
    </main>
  );
}

export function EventCategoryList({
  category,
  searchParams,
}: {
  category: string;
  searchParams: Promise<{ city?: string | string[] }>;
}) {
  return (
    <Suspense
      fallback={
        <main
          className="min-h-screen bg-[#100f10] p-10 text-sm text-white/50"
          role="status"
        >
          Loading events…
        </main>
      }
    >
      <EventCategoryContent category={category} searchParams={searchParams} />
    </Suspense>
  );
}
