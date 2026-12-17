import "server-only";
import { prisma } from "@/server/db/client";
import {
  tmdbImageUrl,
  type TmdbMovieDetails,
  type TmdbMovieSummary,
} from "@/server/services/tmdb";

function slugify(value: string) {
  return (
    value
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "movie"
  );
}

function releaseDate(value: string | undefined) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

export async function syncTmdbSummaries(
  summaries: TmdbMovieSummary[],
  tmdbGenres: Array<{ id: number; name: string }>,
  tmdbLanguages: Array<{
    iso_639_1: string;
    english_name: string;
    name: string;
  }> = [],
) {
  const genreNames = new Map(tmdbGenres.map((genre) => [genre.id, genre.name]));
  const languagesByCode = new Map(
    tmdbLanguages.map((language) => [language.iso_639_1, language]),
  );
  const syncedIds: string[] = [];

  for (const summary of summaries) {
    const languageMetadata = languagesByCode.get(summary.original_language);
    const existing = await prisma.movie.findUnique({
      where: { tmdbId: summary.id },
      select: {
        id: true,
        synopsis: true,
        releaseDate: true,
        posterPath: true,
        backdropPath: true,
      },
    });
    const language = await prisma.language.upsert({
      where: { code: summary.original_language.slice(0, 12) },
      create: {
        code: summary.original_language.slice(0, 12),
        englishName:
          languageMetadata?.english_name ?? summary.original_language,
        nativeName: languageMetadata?.name || null,
      },
      update: languageMetadata
        ? {
            englishName: languageMetadata.english_name,
            nativeName: languageMetadata.name || null,
          }
        : {},
      select: { id: true },
    });
    const genres = await Promise.all(
      summary.genre_ids.flatMap((genreId) => {
        const name = genreNames.get(genreId);
        if (!name) return [];
        const slug = `${slugify(name)}-${genreId}`;
        return [
          prisma.genre.upsert({
            where: { name },
            create: { name, slug },
            update: { name },
            select: { id: true },
          }),
        ];
      }),
    );
    const posterPath =
      tmdbImageUrl(summary.poster_path, "w500") ?? existing?.posterPath ?? null;
    const backdropPath =
      tmdbImageUrl(summary.backdrop_path, "w780") ??
      existing?.backdropPath ??
      null;
    const movieMetadata = {
      title: summary.title,
      originalTitle: summary.original_title ?? null,
      synopsis: summary.overview || existing?.synopsis || null,
      releaseDate:
        releaseDate(summary.release_date) ?? existing?.releaseDate ?? null,
      posterPath,
      backdropPath,
      originalLanguageId: language.id,
      metadataSource: "tmdb",
      metadataUpdatedAt: new Date(),
      tmdbVoteAverage: summary.vote_average,
      tmdbVoteCount: summary.vote_count,
    };
    const local = await prisma.movie.upsert({
      where: { tmdbId: summary.id },
      create: {
        tmdbId: summary.id,
        slug: `${slugify(summary.title)}-${summary.id}`,
        ...movieMetadata,
      },
      update: movieMetadata,
      select: { id: true },
    });
    await prisma.$transaction(async (tx) => {
      if (genres.length) {
        await tx.movieGenre.deleteMany({ where: { movieId: local.id } });
        await tx.movieGenre.createMany({
          data: genres.map((genre) => ({
            movieId: local.id,
            genreId: genre.id,
          })),
          skipDuplicates: true,
        });
      }
      await tx.movieLanguage.upsert({
        where: {
          movieId_languageId_kind: {
            movieId: local.id,
            languageId: language.id,
            kind: "AUDIO",
          },
        },
        create: { movieId: local.id, languageId: language.id, kind: "AUDIO" },
        update: {},
      });
    });
    syncedIds.push(local.id);
  }
  return syncedIds;
}

export async function syncTmdbDetails(
  details: TmdbMovieDetails & { certificate: string | null },
  tmdbGenres: Array<{ id: number; name: string }>,
  tmdbLanguages: Array<{
    iso_639_1: string;
    english_name: string;
    name: string;
  }> = [],
) {
  const genreNames = details.genres ?? [];
  const idsByName = new Map(tmdbGenres.map(({ id, name }) => [name, id]));
  const summary: TmdbMovieSummary = {
    ...details,
    genre_ids: genreNames.flatMap(({ name }) => {
      const id = idsByName.get(name);
      return id === undefined ? [] : [id];
    }),
  };
  const [movieId] = await syncTmdbSummaries(
    [summary],
    tmdbGenres,
    tmdbLanguages,
  );

  await prisma.$transaction(async (tx) => {
    await tx.movie.update({
      where: { id: movieId },
      data: {
        ...(details.runtime != null ? { runtimeMinutes: details.runtime } : {}),
        ...(details.certificate ? { certificate: details.certificate } : {}),
      },
    });
    const cast = details.credits?.cast?.slice(0, 24);
    const crew = details.credits?.crew
      ?.filter(
        (person) =>
          person.job === "Director" || person.department === "Writing",
      )
      .slice(0, 18);

    if (cast) await tx.movieCast.deleteMany({ where: { movieId } });
    if (crew) await tx.movieCrew.deleteMany({ where: { movieId } });

    for (const [index, person] of (cast ?? []).entries()) {
      const profilePath = tmdbImageUrl(person.profile_path, "w185");
      const local = await tx.cast.upsert({
        where: { externalId: String(person.id) },
        create: {
          externalId: String(person.id),
          name: person.name,
          profilePath,
        },
        update: {
          name: person.name,
          ...(profilePath ? { profilePath } : {}),
        },
        select: { id: true },
      });
      await tx.movieCast.create({
        data: {
          movieId,
          castId: local.id,
          characterName: person.character ?? null,
          billingOrder: person.order ?? index,
        },
      });
    }

    for (const person of crew ?? []) {
      const job = person.job || "Crew";
      const profilePath = tmdbImageUrl(person.profile_path, "w185");
      const local = await tx.crew.upsert({
        where: { externalId: String(person.id) },
        create: {
          externalId: String(person.id),
          name: person.name,
          profilePath,
        },
        update: {
          name: person.name,
          ...(profilePath ? { profilePath } : {}),
        },
        select: { id: true },
      });
      await tx.movieCrew.create({
        data: {
          movieId,
          crewId: local.id,
          department: person.department ?? null,
          job,
        },
      });
    }
  });
  return movieId;
}
