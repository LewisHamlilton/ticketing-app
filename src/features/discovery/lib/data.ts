import "server-only";
import { prisma } from "@/server/db/client";
import { getCurrentUser } from "@/server/auth/users";
import { getLiveTmdbHomepageLists } from "@/features/movies/lib/data";

export async function getDiscoveryData(citySlug?: string) {
  const user = await getCurrentUser().catch(() => null);
  const city = citySlug
    ? await prisma.city.findUnique({ where: { slug: citySlug } })
    : await prisma.city.findUnique({ where: { slug: "singapore" } });
  const cities = await prisma.city.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
    select: { id: true, name: true, slug: true },
  });
  const now = new Date();
  const movieWhere = city
    ? {
        OR: [
          {
            showtimes: {
              some: {
                status: "SCHEDULED" as const,
                startsAt: { gte: now },
                auditorium: { cinema: { cityId: city.id } },
              },
            },
          },
          {
            externalShowtimes: {
              some: { startsAt: { gte: now }, theatre: { cityId: city.id } },
            },
          },
        ],
      }
    : {};
  const localMovies = await prisma.movie.findMany({
    where: movieWhere,
    include: {
      genres: { include: { genre: true } },
      reviews: { select: { rating: true } },
      showtimes: {
        where: {
          status: "SCHEDULED",
          startsAt: { gte: now },
          ...(city ? { auditorium: { cinema: { cityId: city.id } } } : {}),
        },
        orderBy: { startsAt: "asc" },
        take: 1,
      },
      externalShowtimes: {
        where: {
          startsAt: { gte: now },
          ...(city ? { theatre: { cityId: city.id } } : {}),
        },
        orderBy: { startsAt: "asc" },
        take: 3,
        include: { theatre: { include: { city: true } } },
      },
    },
    orderBy: [{ releaseDate: "desc" }, { title: "asc" }],
  });
  let liveCatalog = city
    ? await getLiveTmdbHomepageLists(city.countryCode)
    : await getLiveTmdbHomepageLists("SG");
  let usedRegionFallback = false;
  if (
    liveCatalog &&
    liveCatalog.nowPlayingIds.length === 0 &&
    liveCatalog.region === "SG"
  ) {
    const indiaCatalog = await getLiveTmdbHomepageLists("IN");
    if (indiaCatalog?.nowPlayingIds.length) {
      liveCatalog = indiaCatalog;
      usedRegionFallback = true;
    }
  }
  const liveIds = liveCatalog
    ? [
        ...new Set([
          ...liveCatalog.nowPlayingIds,
          ...liveCatalog.upcomingIds,
          ...liveCatalog.popularIds,
        ]),
      ]
    : [];
  const liveMovies = liveIds.length
    ? await prisma.movie.findMany({
        where: { tmdbId: { in: liveIds } },
        include: {
          genres: { include: { genre: true } },
          reviews: { select: { rating: true } },
          showtimes: {
            where: {
              status: "SCHEDULED",
              startsAt: { gte: now },
              ...(city ? { auditorium: { cinema: { cityId: city.id } } } : {}),
            },
            orderBy: { startsAt: "asc" },
            take: 1,
          },
          externalShowtimes: {
            where: {
              startsAt: { gte: now },
              ...(city ? { theatre: { cityId: city.id } } : {}),
            },
            orderBy: { startsAt: "asc" },
            take: 3,
            include: { theatre: { include: { city: true } } },
          },
        },
      })
    : [];
  const liveByTmdbId = new Map(
    liveMovies.flatMap((movie) =>
      movie.tmdbId === null ? [] : [[movie.tmdbId, movie] as const],
    ),
  );
  const orderedLive = (ids: number[]) =>
    ids.flatMap((id) => {
      const movie = liveByTmdbId.get(id);
      return movie ? [movie] : [];
    });
  const nowShowing = orderedLive(liveCatalog?.nowPlayingIds ?? []);
  const comingSoon = orderedLive(liveCatalog?.upcomingIds ?? []);
  const trending = orderedLive(liveCatalog?.popularIds ?? []);
  const orderedHomepageMovies = [
    ...orderedLive(liveCatalog?.nowPlayingIds ?? []),
    ...orderedLive(liveCatalog?.popularIds ?? []),
    ...orderedLive(liveCatalog?.upcomingIds ?? []),
  ].filter(
    (movie, index, all) =>
      all.findIndex((candidate) => candidate.id === movie.id) === index,
  );
  const externalScheduleMovies = localMovies.filter(
    (movie) => movie.externalShowtimes.length > 0,
  );
  const movies =
    liveCatalog && !liveCatalog.unavailable
      ? [...orderedHomepageMovies, ...externalScheduleMovies].filter(
          (movie, index, all) =>
            all.findIndex((candidate) => candidate.id === movie.id) === index,
        )
      : localMovies;
  const events = await prisma.event.findMany({
    where: {
      status: "PUBLISHED",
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
    include: {
      eventVenue: { include: { city: true } },
      showtimes: {
        where: { status: "SCHEDULED", startsAt: { gte: new Date() } },
        orderBy: { startsAt: "asc" },
        take: 1,
      },
      occurrences: {
        where: { startsAt: { gte: new Date() } },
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
  const [favourites, preference] = user
    ? await Promise.all([
        prisma.favourite.findMany({
          where: { userId: user.id, movieId: { not: null } },
          include: {
            movie: { include: { genres: { select: { genreId: true } } } },
          },
        }),
        prisma.userPreference.findUnique({
          where: { userId: user.id },
          include: { genres: { select: { genreId: true } } },
        }),
      ])
    : [[], null];
  const favouriteGenreIds = [
    ...new Set([
      ...favourites.flatMap(
        (item) => item.movie?.genres.map((g) => g.genreId) ?? [],
      ),
      ...(preference?.genres.map((g) => g.genreId) ?? []),
    ]),
  ];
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
    externalScheduleMovies,
    nowShowing:
      liveCatalog && !liveCatalog.unavailable
        ? nowShowing
        : localMovies.filter((movie) => movie.showtimes.length > 0),
    comingSoon:
      liveCatalog && !liveCatalog.unavailable
        ? comingSoon
        : localMovies.filter(
            (movie) => movie.releaseDate && movie.releaseDate > new Date(),
          ),
    trending:
      liveCatalog && !liveCatalog.unavailable
        ? trending
        : [...localMovies].sort(
            (a, b) =>
              b.reviews.length - a.reviews.length ||
              b.showtimes.length - a.showtimes.length,
          ),
    liveCatalog: liveCatalog && !liveCatalog.unavailable,
    liveRegion: liveCatalog?.region ?? null,
    usedRegionFallback,
    tmdbUnavailable: liveCatalog?.unavailable ?? false,
    events,
    formats,
    coupon,
    favouriteMovieId: favourites[0]?.movieId ?? null,
    favouriteGenreIds,
    isPersonalized: !!user && favouriteGenreIds.length > 0,
  };
}

export type DiscoveryData = Awaited<ReturnType<typeof getDiscoveryData>>;
export type DiscoveryMovie = DiscoveryData["movies"][number];
export type DiscoveryEvent = DiscoveryData["events"][number];
