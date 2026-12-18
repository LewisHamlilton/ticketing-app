import "dotenv/config";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { config } from "dotenv";
import { z } from "zod";
import { localCinemaTimeToUtc } from "./lib/cinema-dataset-time";

config({ path: ".env.local", override: true, quiet: true });

const datasetSchema = z.object({
  schemaVersion: z.string(),
  showDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  coverage: z.string(),
  movies: z.array(
    z.object({
      title: z.string().min(1),
      tmdbId: z.number().int().positive().nullable(),
      releaseYear: z.number().int().optional(),
      year: z.number().int().optional(),
    }),
  ),
  cities: z.array(
    z.object({
      name: z.string().min(1),
      countryCode: z.string().length(2),
      timezone: z.string().min(1),
      currency: z.string().length(3),
      theatres: z.array(
        z.object({
          name: z.string().min(1),
          sourceUrl: z.string().url(),
          screenings: z.array(
            z.object({
              movie: z.string().min(1),
              listedTitle: z.string().optional(),
              language: z.string().optional(),
              format: z.string().nullable().optional(),
              times: z.array(z.string().regex(/^\d{2}:\d{2}$/)),
            }),
          ),
        }),
      ),
    }),
  ),
});

function slugify(value: string) {
  return (
    value
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "theatre"
  );
}

function isoDate(date: string) {
  return new Date(`${date}T00:00:00.000Z`);
}

function showtimeSourceKey(parts: string[]) {
  return createHash("sha256").update(parts.join("\u001f")).digest("hex");
}

function comparableTitle(value: string) {
  return value
    .normalize("NFKC")
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

const tmdbLanguageCodes: Record<string, string> = {
  english: "en",
  hindi: "hi",
  kannada: "kn",
  tamil: "ta",
  telugu: "te",
  malayalam: "ml",
  marathi: "mr",
  gujarati: "gu",
  mandarin: "zh",
};

async function main() {
  const filePath = path.resolve(
    process.argv[2] ?? "data/datasets/cinema-showtimes-2026-12-18.json",
  );
  const raw = JSON.parse(await readFile(filePath, "utf8")) as unknown;
  const dataset = datasetSchema.parse(raw);

  const [{ prisma }, tmdb, tmdbSync] = await Promise.all([
    import("@/server/db/client"),
    import("@/server/services/tmdb"),
    import("@/server/services/tmdb-sync"),
  ]);

  let importedTheatres = 0;
  let importedShowtimes = 0;
  let linkedMovies = 0;
  let unresolvedMovies = 0;
  let metadataFailures = 0;
  let cityCounts: Array<{
    city: string;
    theatres: number;
    storedScreenings: number;
    futureScreenings: number;
  }> = [];

  try {
    const movieRows = new Map(
      dataset.movies.map((movie) => [movie.title, movie]),
    );
    const languagesByMovie = new Map<string, Set<string>>();
    for (const city of dataset.cities) {
      for (const theatre of city.theatres) {
        for (const screening of theatre.screenings) {
          if (!screening.language) continue;
          const languageSet =
            languagesByMovie.get(screening.movie) ?? new Set<string>();
          const code = tmdbLanguageCodes[screening.language.toLowerCase()];
          if (code) languageSet.add(code);
          languagesByMovie.set(screening.movie, languageSet);
        }
      }
    }
    const movieIds = new Map<string, string>();
    const citiesByName = new Map(
      (await prisma.city.findMany({ where: { isActive: true } })).map(
        (city) => [comparableTitle(city.name), city],
      ),
    );

    let genres: Awaited<ReturnType<typeof tmdb.getTmdbGenres>> = null;
    let languages: Awaited<ReturnType<typeof tmdb.getTmdbLanguages>> = null;
    if (tmdb.isTmdbConfigured()) {
      [genres, languages] = await Promise.all([
        tmdb.getTmdbGenres(),
        tmdb.getTmdbLanguages(),
      ]);
    }

    for (const movie of dataset.movies) {
      let tmdbId = movie.tmdbId;
      if (!tmdbId && tmdb.isTmdbConfigured()) {
        const releaseYear = movie.releaseYear ?? movie.year;
        const languageCodes = languagesByMovie.get(movie.title) ?? new Set();
        if (releaseYear && languageCodes.size > 0) {
          const regions = [
            ...new Set(dataset.cities.map(({ countryCode }) => countryCode)),
          ];
          const candidates = new Map<number, (typeof dataset.movies)[number]>();
          for (const region of regions) {
            const results = await tmdb
              .searchTmdbMovies(movie.title, region)
              .catch(() => null);
            for (const candidate of results ?? []) {
              const candidateYear = Number(candidate.release_date.slice(0, 4));
              const exactTitle =
                comparableTitle(candidate.title) ===
                  comparableTitle(movie.title) ||
                comparableTitle(candidate.original_title ?? "") ===
                  comparableTitle(movie.title);
              if (
                exactTitle &&
                languageCodes.has(candidate.original_language) &&
                candidateYear === releaseYear
              ) {
                candidates.set(candidate.id, movie);
              }
            }
          }
          if (candidates.size === 1) {
            tmdbId = [...candidates.keys()][0];
            console.log(
              `Resolved TMDB match for "${movie.title}" using exact title, language, and year.`,
            );
          } else {
            unresolvedMovies += 1;
            console.log(
              `Skipped TMDB match for "${movie.title}": no unique exact title/language/year match.`,
            );
            continue;
          }
        } else {
          unresolvedMovies += 1;
          const missing = [
            ...(releaseYear ? [] : ["release year"]),
            ...(languageCodes.size > 0 ? [] : ["source language"]),
          ];
          console.log(
            `Skipped TMDB match for "${movie.title}": ${missing.join(" and ")} missing.`,
          );
          continue;
        }
      }
      if (!tmdbId) {
        unresolvedMovies += 1;
        console.log(
          `Skipped TMDB match for "${movie.title}": TMDB is not configured.`,
        );
        continue;
      }
      const existing = await prisma.movie.findUnique({
        where: { tmdbId },
        select: { id: true, title: true },
      });
      let localMovieId =
        existing &&
        comparableTitle(existing.title) === comparableTitle(movie.title)
          ? existing.id
          : undefined;
      if (tmdb.isTmdbConfigured()) {
        try {
          const details = await tmdb.getTmdbMovieDetails(
            tmdbId,
            dataset.cities[0]?.countryCode ?? "SG",
          );
          if (
            details &&
            comparableTitle(details.title) === comparableTitle(movie.title) &&
            genres &&
            languages
          ) {
            localMovieId = await tmdbSync.syncTmdbDetails(
              details,
              genres,
              languages,
            );
          } else if (details) {
            console.log(
              `Skipped TMDB association for "${movie.title}": the supplied ID title did not match.`,
            );
            localMovieId = undefined;
          } else {
            metadataFailures += 1;
          }
        } catch {
          metadataFailures += 1;
        }
      }
      if (localMovieId) {
        movieIds.set(movie.title, localMovieId);
        linkedMovies += 1;
      }
    }

    for (const cityData of dataset.cities) {
      const city = citiesByName.get(comparableTitle(cityData.name));
      if (
        !city ||
        city.countryCode !== cityData.countryCode ||
        city.timezone !== cityData.timezone
      ) {
        throw new Error(
          `Dataset city configuration does not match the existing ${cityData.name} city record.`,
        );
      }
      for (const theatreData of cityData.theatres) {
        const theatreSlug = slugify(theatreData.name);
        const theatre = await prisma.theatreListing.upsert({
          where: { cityId_slug: { cityId: city.id, slug: theatreSlug } },
          create: {
            cityId: city.id,
            name: theatreData.name,
            slug: theatreSlug,
            sourceUrl: theatreData.sourceUrl,
            datasetDate: isoDate(dataset.showDate),
            coverage: dataset.coverage,
          },
          update: {
            name: theatreData.name,
            sourceUrl: theatreData.sourceUrl,
            datasetDate: isoDate(dataset.showDate),
            coverage: dataset.coverage,
          },
          select: { id: true },
        });
        importedTheatres += 1;

        for (const screening of theatreData.screenings) {
          const movie = movieRows.get(screening.movie);
          if (!movie) {
            throw new Error(
              `Screening references undeclared dataset movie "${screening.movie}".`,
            );
          }
          const movieId = movieIds.get(movie.title) ?? null;
          const movieTitle = screening.listedTitle ?? movie.title;
          for (const time of screening.times) {
            const startsAt = localCinemaTimeToUtc(
              dataset.showDate,
              time,
              city.timezone,
            );
            const sourceKey = showtimeSourceKey([
              city.slug,
              theatreSlug,
              dataset.showDate,
              startsAt.toISOString(),
              comparableTitle(movieTitle),
              comparableTitle(screening.language ?? ""),
              comparableTitle(screening.format ?? ""),
            ]);
            await prisma.externalShowtime.upsert({
              where: { sourceKey },
              create: {
                sourceKey,
                theatreId: theatre.id,
                movieId,
                movieTitle,
                startsAt,
                showDate: isoDate(dataset.showDate),
                language: screening.language ?? null,
                format: screening.format ?? null,
                sourceUrl: theatreData.sourceUrl,
                datasetDate: isoDate(dataset.showDate),
              },
              update: {
                theatreId: theatre.id,
                movieId,
                movieTitle,
                startsAt,
                showDate: isoDate(dataset.showDate),
                language: screening.language ?? null,
                format: screening.format ?? null,
                sourceUrl: theatreData.sourceUrl,
                datasetDate: isoDate(dataset.showDate),
              },
            });
            importedShowtimes += 1;
          }
        }
      }
    }

    const importedCities = await prisma.city.findMany({
      where: {
        name: { in: dataset.cities.map(({ name }) => name) },
      },
      select: {
        name: true,
        theatreListings: {
          select: {
            showtimes: { select: { startsAt: true } },
          },
        },
      },
    });
    const now = new Date();
    cityCounts = importedCities.map((city) => {
      const screenings = city.theatreListings.flatMap(
        ({ showtimes }) => showtimes,
      );
      return {
        city: city.name,
        theatres: city.theatreListings.length,
        storedScreenings: screenings.length,
        futureScreenings: screenings.filter(({ startsAt }) => startsAt >= now)
          .length,
      };
    });
  } finally {
    await prisma.$disconnect();
  }

  console.log(
    JSON.stringify(
      {
        showDate: dataset.showDate,
        coverage: dataset.coverage,
        importedTheatreUpserts: importedTheatres,
        importedShowtimeUpserts: importedShowtimes,
        persistedByCity: cityCounts,
        tmdbLinkedMovies: linkedMovies,
        unresolvedMovies,
        metadataFailures,
        expiredFiltering:
          "Customer queries filter startsAt against current time.",
      },
      null,
      2,
    ),
  );
}

main().catch((error: unknown) => {
  console.error(
    error instanceof Error ? error.message : "Cinema dataset import failed.",
  );
  process.exitCode = 1;
});
