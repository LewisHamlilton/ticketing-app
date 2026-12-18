import "server-only";
import { prisma } from "@/server/db/client";
import {
  getDateKeys,
  getTodayKey,
  getZonedDayRange,
  isDateKey,
} from "@/features/movies/lib/dates";

async function resolveCity(citySlug?: string) {
  return citySlug
    ? prisma.city.findUnique({ where: { slug: citySlug } })
    : prisma.city.findUnique({ where: { slug: "singapore" } });
}

function dateContext(timeZone: string, requestedDate?: string) {
  const today = getTodayKey(timeZone);
  const selectedDate = isDateKey(requestedDate) ? requestedDate : today;
  const range = getZonedDayRange(selectedDate, timeZone);
  const now = new Date();
  return {
    today,
    selectedDate,
    dateOnly: new Date(`${selectedDate}T00:00:00.000Z`),
    dateOptions: getDateKeys(today),
    ...range,
    now,
    notBefore: range.start > now ? range.start : now,
  };
}

const showtimeInclude = {
  where: {
    movieId: { not: null },
    status: "SCHEDULED" as const,
  },
  orderBy: { startsAt: "asc" as const },
  include: {
    auditorium: { select: { customFormatLabel: true } },
    movie: {
      select: {
        id: true,
        slug: true,
        title: true,
        posterPath: true,
        certificate: true,
        runtimeMinutes: true,
      },
    },
    language: true,
  },
};

export async function getCinemaDirectoryData(
  citySlug?: string,
  requestedDate?: string,
) {
  const city = await resolveCity(citySlug);
  const timeZone = city?.timezone ?? "Asia/Singapore";
  const date = dateContext(timeZone, requestedDate);
  const [cinemas, theatreListings, cities] = await Promise.all([
    city
      ? prisma.cinema.findMany({
          where: { cityId: city.id, isActive: true },
          include: {
            city: true,
            facilities: { orderBy: { type: "asc" } },
            auditoriums: {
              include: {
                showtimes: {
                  ...showtimeInclude,
                  where: {
                    ...showtimeInclude.where,
                    startsAt: { gte: date.notBefore, lt: date.end },
                  },
                },
              },
            },
          },
          orderBy: { name: "asc" },
        })
      : Promise.resolve([]),
    city
      ? prisma.theatreListing.findMany({
          where: { cityId: city.id },
          include: {
            city: true,
            showtimes: {
              where: {
                startsAt: { gte: date.notBefore, lt: date.end },
                showDate: date.dateOnly,
              },
              include: {
                movie: {
                  select: {
                    id: true,
                    slug: true,
                    title: true,
                    posterPath: true,
                  },
                },
              },
              orderBy: { startsAt: "asc" },
            },
          },
          orderBy: { name: "asc" },
        })
      : Promise.resolve([]),
    prisma.city.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, slug: true },
    }),
  ]);
  return { city, cities, cinemas, theatreListings, ...date };
}

export async function getCinemaDetailData(
  slug: string,
  requestedDate?: string,
  movieSlug?: string,
) {
  const cinema = await prisma.cinema.findUnique({
    where: { slug },
    include: { city: true },
  });
  if (!cinema || !cinema.isActive) return null;
  const movieFilter = movieSlug ? { movie: { slug: movieSlug } } : {};
  const date = dateContext(cinema.timezone, requestedDate);
  const fullCinema = await prisma.cinema.findUnique({
    where: { id: cinema.id },
    include: {
      city: true,
      facilities: { orderBy: { type: "asc" } },
      auditoriums: {
        where: {
          showtimes: {
            some: {
              movieId: { not: null },
              status: "SCHEDULED",
              ...movieFilter,
              startsAt: { gte: date.notBefore, lt: date.end },
            },
          },
        },
        include: {
          showtimes: {
            ...showtimeInclude,
            where: {
              ...showtimeInclude.where,
              ...movieFilter,
              startsAt: { gte: date.notBefore, lt: date.end },
            },
          },
        },
      },
    },
  });
  if (!fullCinema) return null;
  return { cinema: fullCinema, ...date };
}

export async function getTheatreListingDetailData(
  citySlug: string,
  theatreSlug: string,
  requestedDate?: string,
  movieSlug?: string,
) {
  const city = await prisma.city.findUnique({ where: { slug: citySlug } });
  if (!city || !city.isActive) return null;
  const movieFilter = movieSlug ? { movie: { slug: movieSlug } } : {};
  const date = dateContext(city.timezone, requestedDate);
  const theatre = await prisma.theatreListing.findUnique({
    where: { cityId_slug: { cityId: city.id, slug: theatreSlug } },
    include: {
      city: true,
      showtimes: {
        where: {
          ...movieFilter,
          startsAt: { gte: date.notBefore, lt: date.end },
          showDate: date.dateOnly,
        },
        include: {
          movie: {
            select: { id: true, slug: true, title: true, posterPath: true },
          },
        },
        orderBy: { startsAt: "asc" },
      },
    },
  });
  return theatre ? { city, theatre, ...date } : null;
}

export type CinemaDirectoryData = Awaited<
  ReturnType<typeof getCinemaDirectoryData>
>;
