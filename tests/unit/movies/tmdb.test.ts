import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  getTmdbGenres,
  getTmdbLanguages,
  getTmdbMovieDetails,
  getTmdbMovieList,
  isTmdbConfigured,
  searchTmdbMovies,
  TmdbRequestError,
  tmdbImageUrl,
} from "@/server/services/tmdb";

const token = "unit-test-bearer-token";
const originalToken = process.env.TMDB_API_KEY;

function response(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("server-side TMDB adapter", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    process.env.TMDB_API_KEY = token;
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    if (originalToken === undefined) delete process.env.TMDB_API_KEY;
    else process.env.TMDB_API_KEY = originalToken;
    vi.unstubAllGlobals();
  });

  it("returns no data and makes no request when the token is missing", async () => {
    delete process.env.TMDB_API_KEY;
    expect(isTmdbConfigured()).toBe(false);
    await expect(getTmdbMovieList("popular", "SG")).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("uses a server bearer header and caches popular listing responses", async () => {
    fetchMock.mockResolvedValueOnce(
      response({
        results: [
          {
            id: 550,
            title: "Fight Club",
            original_language: "en",
            genre_ids: [18],
            vote_average: 8.4,
            vote_count: 100,
          },
        ],
      }),
    );
    const movies = await getTmdbMovieList("popular", "SG");
    expect(movies?.[0]?.title).toBe("Fight Club");
    const [input, init] = fetchMock.mock.calls[0] ?? [];
    const requestUrl = new URL(String(input));
    expect(requestUrl.pathname).toBe("/3/movie/popular");
    expect(requestUrl.searchParams.get("region")).toBe("SG");
    expect(new Headers(init?.headers).get("authorization")).toBe(
      `Bearer ${token}`,
    );
    expect(init).toMatchObject({ next: { revalidate: 1800 } });
    expect(requestUrl.href).not.toContain(token);
  });

  it("handles search, genre and language response shapes", async () => {
    fetchMock
      .mockResolvedValueOnce(response({ results: [] }))
      .mockResolvedValueOnce(response({ genres: [{ id: 18, name: "Drama" }] }))
      .mockResolvedValueOnce(
        response([
          { iso_639_1: "en", english_name: "English", name: "English" },
        ]),
      );
    await expect(searchTmdbMovies("A film", "IN")).resolves.toEqual([]);
    await expect(getTmdbGenres()).resolves.toEqual([{ id: 18, name: "Drama" }]);
    await expect(getTmdbLanguages()).resolves.toEqual([
      { iso_639_1: "en", english_name: "English", name: "English" },
    ]);
  });

  it("maps details, local certification and a YouTube trailer", async () => {
    fetchMock.mockResolvedValueOnce(
      response({
        id: 550,
        title: "Fight Club",
        original_language: "en",
        genre_ids: [18],
        runtime: 139,
        vote_average: 8.4,
        vote_count: 20000,
        release_dates: {
          results: [
            {
              iso_3166_1: "US",
              release_dates: [{ certification: "R" }],
            },
          ],
        },
        credits: {
          cast: [
            {
              id: 1,
              name: "Performer",
              character: "Role",
              profile_path: null,
            },
          ],
          crew: [{ id: 2, name: "Director", job: "Director" }],
        },
        videos: {
          results: [
            {
              key: "abcdEFG1234",
              site: "YouTube",
              type: "Trailer",
              official: true,
            },
          ],
        },
      }),
    );
    const details = await getTmdbMovieDetails(550, "US");
    expect(details).toMatchObject({
      runtime: 139,
      certificate: "R",
      trailer: { key: "abcdEFG1234", official: true },
      vote_average: 8.4,
    });
  });

  it("tolerates incomplete detail records without posters, ratings or trailers", async () => {
    fetchMock.mockResolvedValueOnce(
      response({
        id: 550,
        title: "Incomplete record",
        original_language: "en",
        genre_ids: [],
        poster_path: null,
        backdrop_path: null,
      }),
    );
    const details = await getTmdbMovieDetails(550, "SG");
    expect(details).toMatchObject({
      certificate: null,
      trailer: null,
      poster_path: null,
      backdrop_path: null,
    });
  });

  it.each([401, 429, 503])(
    "fails closed with a generic error for HTTP %s responses",
    async (status) => {
      fetchMock.mockResolvedValueOnce(response({}, status));
      await expect(getTmdbGenres()).rejects.toMatchObject({
        name: "TmdbRequestError",
        message: "TMDB request failed or returned invalid data.",
      });
    },
  );

  it("handles network errors, empty responses and missing image paths", async () => {
    fetchMock.mockRejectedValueOnce(new Error("simulated offline"));
    await expect(getTmdbGenres()).rejects.toBeInstanceOf(TmdbRequestError);
    fetchMock.mockResolvedValueOnce(response({ results: [] }));
    await expect(getTmdbMovieList("upcoming", "SG")).resolves.toEqual([]);
    expect(tmdbImageUrl(null)).toBeNull();
    expect(tmdbImageUrl("/../secret.jpg")).toBeNull();
    expect(tmdbImageUrl("/poster.jpg", "w500")).toBe(
      "https://image.tmdb.org/t/p/w500/poster.jpg",
    );
  });
});
