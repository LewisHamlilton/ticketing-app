import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { SiteHeader } from "@/components/navigation/site-header";
import { prisma } from "@/server/db/client";

async function SearchContent({ searchParams }: PageProps<"/search">) {
  await connection();
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const city = await prisma.city.findUnique({
    where: {
      slug: typeof params.city === "string" ? params.city : "singapore",
    },
    select: { id: true, name: true, slug: true },
  });
  const cities = await prisma.city.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
    select: { id: true, name: true, slug: true },
  });
  const contains = { contains: q, mode: "insensitive" as const };
  const [movies, cinemas, events] = q
    ? await Promise.all([
        prisma.movie.findMany({
          where: {
            OR: [{ title: contains }, { synopsis: contains }],
            showtimes: {
              some: {
                status: "SCHEDULED",
                startsAt: { gte: new Date() },
                ...(city
                  ? { auditorium: { cinema: { cityId: city.id } } }
                  : {}),
              },
            },
          },
          take: 8,
          orderBy: { title: "asc" },
          select: { id: true, title: true, slug: true },
        }),
        prisma.cinema.findMany({
          where: {
            isActive: true,
            cityId: city?.id,
            OR: [{ name: contains }, { address: contains }],
          },
          take: 8,
          orderBy: { name: "asc" },
          select: { id: true, name: true, slug: true, address: true },
        }),
        prisma.event.findMany({
          where: {
            status: "PUBLISHED",
            AND: [
              {
                OR: [
                  { title: contains },
                  { description: contains },
                  { category: contains },
                ],
              },
              {
                OR: [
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
                  {
                    occurrences: {
                      some: {
                        startsAt: { gte: new Date() },
                        ...(city ? { venue: { cityId: city.id } } : {}),
                      },
                    },
                  },
                ],
              },
            ],
          },
          take: 8,
          orderBy: { startsAt: "asc" },
          select: { id: true, title: true, slug: true, category: true },
        }),
      ])
    : [[], [], []];
  return (
    <main className="min-h-screen bg-[#100f10] text-white">
      <SiteHeader cities={cities} selectedCity={city?.slug} />
      <div className="mx-auto max-w-5xl px-5 py-12">
        <h1 className="text-4xl font-semibold">Search</h1>
        {!q ? (
          <p className="mt-5 text-white/55">
            Search across local movies, cinemas and published events.
          </p>
        ) : (
          <>
            <p className="mt-3 text-sm text-white/50">Results for “{q}”</p>
            {[
              [
                "Movies",
                movies.map((x) => ({
                  href: `/movies/${x.slug}`,
                  title: x.title,
                  detail: "Movie",
                })),
              ],
              [
                "Cinemas",
                cinemas.map((x) => ({
                  href: `/cinemas/${x.slug}`,
                  title: x.name,
                  detail: x.address,
                })),
              ],
              [
                "Events",
                events.map((x) => ({
                  href: `/events/${x.slug}`,
                  title: x.title,
                  detail: x.category.replaceAll("_", " "),
                })),
              ],
            ].map(([label, items]) => (
              <section key={label as string} className="mt-8">
                <h2 className="text-xl font-semibold">{label as string}</h2>
                {(items as { href: string; title: string; detail: string }[])
                  .length ? (
                  <ul className="mt-3 grid gap-2">
                    {(
                      items as { href: string; title: string; detail: string }[]
                    ).map((x) => (
                      <li key={x.href}>
                        <Link
                          className="block rounded-xl border border-white/10 p-4 hover:border-[#ed3b43]/40"
                          href={x.href}
                        >
                          <strong>{x.title}</strong>
                          <span className="ml-3 text-xs text-white/50">
                            {x.detail}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-sm text-white/40">
                    No matching {String(label).toLowerCase()}.
                  </p>
                )}
              </section>
            ))}
          </>
        )}
      </div>
    </main>
  );
}
export default function SearchPage(props: PageProps<"/search">) {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen p-8 text-white/55" role="status">
          Searching…
        </main>
      }
    >
      <SearchContent {...props} />
    </Suspense>
  );
}
