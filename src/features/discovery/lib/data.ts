import "server-only";
import { prisma } from "@/server/db/client";

export async function getDiscoveryData(citySlug?: string) {
  const city = citySlug
    ? await prisma.city.findUnique({ where: { slug: citySlug } })
    : await prisma.city.findUnique({ where: { slug: "singapore" } });
  const cities = await prisma.city.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
    select: { id: true, name: true, slug: true },
  });
  const movieWhere = city
    ? {
        showtimes: {
          some: {
            status: "SCHEDULED" as const,
            startsAt: { gte: new Date() },
            auditorium: { cinema: { cityId: city.id } },
          },
        },
      }
    : {};
  const movies = await prisma.movie.findMany({
    where: movieWhere,
    include: {
      genres: { include: { genre: true } },
      reviews: { select: { rating: true } },
      showtimes: {
        where: {
          status: "SCHEDULED",
          startsAt: { gte: new Date() },
          ...(city ? { auditorium: { cinema: { cityId: city.id } } } : {}),
        },
        orderBy: { startsAt: "asc" },
        take: 1,
      },
    },
    orderBy: [{ releaseDate: "desc" }, { title: "asc" }],
  });
  const events = await prisma.event.findMany({
    where: {
      status: "PUBLISHED",
      showtimes: {
        some: {
          status: "SCHEDULED",
          startsAt: { gte: new Date() },
          ...(city ? { auditorium: { eventVenue: { cityId: city.id } } } : {}),
        },
      },
    },
    include: {
      eventVenue: { include: { city: true } },
      showtimes: {
        where: { status: "SCHEDULED", startsAt: { gte: new Date() } },
        orderBy: { startsAt: "asc" },
        take: 1,
      },
    },
    orderBy: { startsAt: "asc" },
  });
  const coupon = await prisma.coupon.findUnique({
    where: { code: "WELCOME-DEMO" },
    select: { code: true, description: true, percentageBasisPoints: true },
  });
  const favourite = await prisma.favourite.findFirst({
    where: { userId: "user-demo", movieId: { not: null } },
    select: { movieId: true },
  });
  const formats = await prisma.auditorium.findMany({
    where: city ? { cinema: { cityId: city.id } } : {},
    select: { format: true },
    distinct: ["format"],
    orderBy: { format: "asc" },
  });
  return {
    city,
    cities,
    movies,
    events,
    formats,
    coupon,
    favouriteMovieId: favourite?.movieId ?? null,
  };
}

export type DiscoveryData = Awaited<ReturnType<typeof getDiscoveryData>>;
export type DiscoveryMovie = DiscoveryData["movies"][number];
export type DiscoveryEvent = DiscoveryData["events"][number];
