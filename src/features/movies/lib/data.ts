import "server-only";
import { AuditoriumFormat, Prisma } from "@/generated/prisma/client";
import { prisma } from "@/server/db/client";
import {
  getDateKeys,
  getTodayKey,
  getZonedDayRange,
  isDateKey,
} from "@/features/movies/lib/dates";
import {
  getTmdbGenres,
  getTmdbLanguages,
  getTmdbMovieDetails,
  getTmdbMovieList,
  isTmdbConfigured,
  searchTmdbMovies,
  TmdbRequestError,
} from "@/server/services/tmdb";
import {
  syncTmdbDetails,
  syncTmdbSummaries,
} from "@/server/services/tmdb-sync";

export type MovieCatalogFilters = {
  query?: string;
  genre?: string;
  language?: string;
  format?: string;
  status?: string;
  sort?: string;
  city?: string;
};

async function syncTmdbListing(query: string, region: string) {
  if (!isTmdbConfigured()) return { movieIds: [] as number[], failed: false };
  try {
    const [summaries, genres, languages] = query
      ? await Promise.all([
          searchTmdbMovies(query, region).then((result) => result ?? []),
          getTmdbGenres(),
          getTmdbLanguages(),
        ])
      : await Promise.all([
          Promise.all([
            getTmdbMovieList("now_playing", region),
            getTmdbMovieList("upcoming", region),
            getTmdbMovieList("popular", region),
          ]).then((results) => results.flatMap((result) => result ?? [])),
          getTmdbGenres(),
          getTmdbLanguages(),
        ]);
    const uniqueSummaries = summaries.filter(
      (movie, index, all) =>
        all.findIndex((candidate) => candidate.id === movie.id) === index,
    );
    if (uniqueSummaries.length && genres && languages) {
      await syncTmdbSummaries(uniqueSummaries, genres, languages);
    }
    return {
      movieIds: uniqueSummaries.map(({ id }) => id),
      failed: false,
    };
  } catch (error) {
    if (error instanceof TmdbRequestError) {
      return { movieIds: [] as number[], failed: true };
    }
    throw error;
  }
}

export async function getLiveTmdbHomepageLists(region: string) {
  if (!isTmdbConfigured()) return null;
  try {
    const [nowPlaying, upcoming, popular, genres, languages] =
      await Promise.all([
        getTmdbMovieList("now_playing", region),
        getTmdbMovieList("upcoming", region),
        getTmdbMovieList("popular", region),
        getTmdbGenres(),
        getTmdbLanguages(),
      ]);
    const unique = new Map(
      [...(nowPlaying ?? []), ...(upcoming ?? []), ...(popular ?? [])].map(
        (movie) => [movie.id, movie],
      ),
    );
    if (unique.size && genres && languages) {
      await syncTmdbSummaries([...unique.values()], genres, languages);
    }
    return {
      region,
      nowPlayingIds: (nowPlaying ?? []).map((movie) => movie.id),
      upcomingIds: (upcoming ?? []).map((movie) => movie.id),
      popularIds: (popular ?? []).map((movie) => movie.id),
      unavailable: false,
    };
  } catch (error) {
    if (error instanceof TmdbRequestError) {
      return {
        region,
        nowPlayingIds: [] as number[],
        upcomingIds: [] as number[],
        popularIds: [] as number[],
        unavailable: true,
      };
    }
    throw error;
  }
}

export async function getMovieCatalogData(filters: MovieCatalogFilters = {}) {
  const city = filters.city
    ? await prisma.city.findUnique({ where: { slug: filters.city } })
    : await prisma.city.findUnique({ where: { slug: "singapore" } });
  const tmdb = await syncTmdbListing(
    filters.query?.trim() ?? "",
    city?.countryCode ?? "SG",
  );
  const now = new Date();
  const importedShowtimeScope: Prisma.ExternalShowtimeWhereInput = {
    startsAt: { gte: now },
    ...(city ? { theatre: { cityId: city.id } } : {}),
  };
  const query = filters.query?.trim().slice(0, 100);
  const genre = filters.genre?.trim();
  const language = filters.language?.trim();
  const format = Object.values(AuditoriumFormat).includes(
    filters.format as AuditoriumFormat,
  )
    ? (filters.format as AuditoriumFormat)
    : undefined;
  const status =
    filters.status === "now" || filters.status === "coming"
      ? filters.status
      : "all";

  const and: Prisma.MovieWhereInput[] = [];
  if (query) {
    and.push({
      OR: [
        { title: { contains: query, mode: "insensitive" } },
        { originalTitle: { contains: query, mode: "insensitive" } },
        { synopsis: { contains: query, mode: "insensitive" } },
        {
          genres: {
            some: { genre: { name: { contains: query, mode: "insensitive" } } },
          },
        },
        {
          cast: {
            some: { cast: { name: { contains: query, mode: "insensitive" } } },
          },
        },
        ...(tmdb.movieIds.length ? [{ tmdbId: { in: tmdb.movieIds } }] : []),
      ],
    });
  }
  if (genre) and.push({ genres: { some: { genre: { slug: genre } } } });
  if (language) {
    and.push({
      OR: [
        { originalLanguage: { code: language } },
        {
          languages: { some: { language: { code: language }, kind: "AUDIO" } },
        },
        {
          showtimes: {
            some: { language: { code: language }, status: "SCHEDULED" },
          },
        },
        ...(language
          ? [
              {
                externalShowtimes: {
                  some: {
                    ...importedShowtimeScope,
                    language: {
                      equals:
                        (
                          {
                            en: "English",
                            hi: "Hindi",
                            kn: "Kannada",
                            ta: "Tamil",
                            te: "Telugu",
                            ml: "Malayalam",
                            mr: "Marathi",
                            gu: "Gujarati",
                            zh: "Mandarin",
                          } as Record<string, string>
                        )[language] ?? language,
                      mode: "insensitive" as const,
                    },
                  },
                },
              },
            ]
          : []),
      ],
    });
  }
  if (format) {
    and.push({
      OR: [
        {
          showtimes: {
            some: {
              format,
              status: "SCHEDULED",
              startsAt: { gte: now },
              ...(city ? { auditorium: { cinema: { cityId: city.id } } } : {}),
            },
          },
        },
        {
          externalShowtimes: {
            some: {
              ...importedShowtimeScope,
              format: {
                contains:
                  format === "IMAX_3D"
                    ? "IMAX 3D"
                    : format === "IMAX_LASER"
                      ? "IMAX Laser"
                      : format === "THREE_D"
                        ? "3D"
                        : format === "TWO_D"
                          ? "2D"
                          : format.replaceAll("_", " "),
                mode: "insensitive",
              },
            },
          },
        },
      ],
    });
  }
  if (status === "now") {
    and.push({
      OR: [
        {
          showtimes: {
            some: {
              status: "SCHEDULED",
              startsAt: { gte: now },
              ...(city ? { auditorium: { cinema: { cityId: city.id } } } : {}),
            },
          },
        },
        { externalShowtimes: { some: importedShowtimeScope } },
      ],
    });
  } else if (status === "coming") {
    and.push({ releaseDate: { gt: now } });
  }

  if (city && !query && status === "all") {
    and.push({
      OR: [
        {
          showtimes: {
            some: {
              status: "SCHEDULED",
              startsAt: { gte: now },
              auditorium: { cinema: { cityId: city.id } },
            },
          },
        },
        { releaseDate: { gt: now } },
        ...(tmdb.movieIds.length ? [{ tmdbId: { in: tmdb.movieIds } }] : []),
        { externalShowtimes: { some: importedShowtimeScope } },
      ],
    });
  }

  const [movies, genres, languages, cinemas, cities] = await Promise.all([
    prisma.movie.findMany({
      where: and.length ? { AND: and } : undefined,
      include: {
        originalLanguage: true,
        genres: { include: { genre: true } },
        languages: { where: { kind: "AUDIO" }, include: { language: true } },
        reviews: { select: { rating: true } },
        showtimes: {
          where: {
            status: "SCHEDULED",
            startsAt: { gte: now },
            ...(city ? { auditorium: { cinema: { cityId: city.id } } } : {}),
          },
          orderBy: { startsAt: "asc" },
          take: 5,
          include: {
            language: true,
            auditorium: { include: { cinema: { include: { city: true } } } },
          },
        },
        externalShowtimes: {
          where: importedShowtimeScope,
          orderBy: { startsAt: "asc" },
          take: 5,
          include: { theatre: { include: { city: true } } },
        },
      },
      orderBy:
        filters.sort === "popular"
          ? [
              { tmdbVoteCount: "desc" },
              { tmdbVoteAverage: "desc" },
              { releaseDate: "desc" },
              { title: "asc" },
            ]
          : [{ releaseDate: "desc" }, { title: "asc" }],
      take: 100,
    }),
    prisma.genre.findMany({ orderBy: { name: "asc" } }),
    prisma.language.findMany({ orderBy: { englishName: "asc" } }),
    prisma.cinema.findMany({
      where: { isActive: true, ...(city ? { cityId: city.id } : {}) },
      select: { id: true, name: true, slug: true },
      orderBy: { name: "asc" },
    }),
    prisma.city.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, slug: true },
    }),
  ]);

  return {
    city,
    movies,
    genres,
    languages,
    cinemas,
    cities,
    formats: Object.values(AuditoriumFormat),
    tmdbConfigured: isTmdbConfigured(),
    tmdbUnavailable: tmdb.failed,
  };
}

export async function getMovieDetailData(
  slug: string,
  citySlug?: string,
  requestedDate?: string,
) {
  const city = citySlug
    ? await prisma.city.findUnique({ where: { slug: citySlug } })
    : await prisma.city.findUnique({ where: { slug: "singapore" } });
  const currentDate = getTodayKey(city?.timezone ?? "Asia/Singapore");
  const selectedDate = isDateKey(requestedDate) ? requestedDate : currentDate;
  const movie = await prisma.movie.findUnique({
    where: { slug },
    select: { id: true, tmdbId: true },
  });
  let tmdbUnavailable = false;
  let trailer: {
    key: string;
    site: string;
    type: string;
    official?: boolean;
    name?: string;
  } | null = null;
  if (movie?.tmdbId && isTmdbConfigured()) {
    try {
      const [details, genres, languages] = await Promise.all([
        getTmdbMovieDetails(movie.tmdbId, city?.countryCode ?? "SG"),
        getTmdbGenres(),
        getTmdbLanguages(),
      ]);
      if (details && genres && languages) {
        await syncTmdbDetails(details, genres, languages);
        trailer = details.trailer;
      }
    } catch (error) {
      if (error instanceof TmdbRequestError) tmdbUnavailable = true;
      else throw error;
    }
  }
  const { start, end } = getZonedDayRange(
    selectedDate,
    city?.timezone ?? "Asia/Singapore",
  );
  const now = new Date();
  const notBefore = start > now ? start : now;
  const showDate = new Date(`${selectedDate}T00:00:00.000Z`);
  const [fullMovie, showtimes, externalShowtimes] = movie
    ? await Promise.all([
        prisma.movie.findUnique({
          where: { id: movie.id },
          include: {
            originalLanguage: true,
            genres: { include: { genre: true } },
            languages: {
              where: { kind: "AUDIO" },
              include: { language: true },
            },
            cast: {
              orderBy: { billingOrder: "asc" },
              take: 20,
              include: { cast: true },
            },
            crew: {
              where: { OR: [{ job: "Director" }, { department: "Writing" }] },
              include: { crew: true },
            },
            reviews: {
              orderBy: { createdAt: "desc" },
              take: 20,
              include: { user: { select: { name: true } } },
            },
          },
        }),
        prisma.showtime.findMany({
          where: {
            movieId: movie.id,
            status: "SCHEDULED",
            startsAt: { gte: notBefore, lt: end },
            ...(city ? { auditorium: { cinema: { cityId: city.id } } } : {}),
          },
          orderBy: { startsAt: "asc" },
          include: {
            language: true,
            auditorium: {
              include: {
                cinema: { include: { city: true, facilities: true } },
              },
            },
          },
        }),
        prisma.externalShowtime.findMany({
          where: {
            movieId: movie.id,
            showDate,
            startsAt: { gte: notBefore, lt: end },
            ...(city ? { theatre: { cityId: city.id } } : {}),
          },
          orderBy: { startsAt: "asc" },
          include: { theatre: { include: { city: true } } },
        }),
      ])
    : [null, [], []];
  return {
    city,
    movie: fullMovie,
    showtimes,
    externalShowtimes,
    currentDate,
    selectedDate,
    dateOptions: getDateKeys(currentDate),
    tmdbUnavailable,
    trailer,
  };
}

export type MovieCatalogMovie = Awaited<
  ReturnType<typeof getMovieCatalogData>
>["movies"][number];
export type MovieDetailData = Awaited<ReturnType<typeof getMovieDetailData>>;
