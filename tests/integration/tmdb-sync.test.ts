import "dotenv/config";
import { afterAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { prisma } from "../../src/server/db/client";
import { syncTmdbSummaries } from "../../src/server/services/tmdb-sync";

const tmdbId = 2_147_483_601;
const testMovieId = "tmdb-metadata-preservation-test";
const testSlug = "tmdb-metadata-preservation-test";

describe("TMDB metadata synchronization", () => {
  afterAll(async () => {
    await prisma.movie.deleteMany({ where: { id: testMovieId } });
    await prisma.$disconnect();
  });

  it("matches by TMDB ID and retains local metadata when provider fields are missing", async () => {
    await prisma.movie.deleteMany({ where: { id: testMovieId } });
    await prisma.movie.create({
      data: {
        id: testMovieId,
        tmdbId,
        title: "Existing local listing",
        slug: testSlug,
        synopsis: "Existing synopsis",
        releaseDate: new Date("2026-01-15T00:00:00.000Z"),
        posterPath: "/images/local-poster.jpg",
        backdropPath: "/images/local-backdrop.jpg",
        originalLanguageId: "language-en",
        metadataSource: "local",
        genres: { create: { genreId: "genre-drama" } },
      },
    });

    const syncedIds = await syncTmdbSummaries(
      [
        {
          id: tmdbId,
          title: "TMDB title",
          original_title: null,
          overview: null,
          release_date: "",
          poster_path: null,
          backdrop_path: null,
          original_language: "en",
          genre_ids: [],
          vote_average: 0,
          vote_count: 0,
        },
      ],
      [],
      [],
    );

    const synced = await prisma.movie.findUniqueOrThrow({
      where: { id: testMovieId },
      include: { genres: { include: { genre: true } } },
    });
    expect(syncedIds).toEqual([testMovieId]);
    expect(synced.tmdbId).toBe(tmdbId);
    expect(synced.title).toBe("TMDB title");
    expect(synced.synopsis).toBe("Existing synopsis");
    expect(synced.releaseDate?.toISOString()).toContain("2026-01-15");
    expect(synced.posterPath).toBe("/images/local-poster.jpg");
    expect(synced.backdropPath).toBe("/images/local-backdrop.jpg");
    expect(synced.genres.map(({ genre }) => genre.name)).toContain("Drama");
  });
});
