import "server-only";
import { z } from "zod";

const nullableText = z.string().nullable().optional();

const movieSummarySchema = z
  .object({
    id: z.number().int().positive(),
    title: z.string().min(1),
    original_title: nullableText,
    overview: nullableText,
    release_date: z.string().optional().default(""),
    poster_path: nullableText,
    backdrop_path: nullableText,
    original_language: z.string().optional().default("en"),
    genre_ids: z.array(z.number().int()).optional().default([]),
    vote_average: z.number().optional().default(0),
    vote_count: z.number().int().optional().default(0),
  })
  .passthrough();

const movieListSchema = z.object({ results: z.array(movieSummarySchema) });
const genreListSchema = z.object({
  genres: z.array(z.object({ id: z.number().int(), name: z.string().min(1) })),
});
const languageListSchema = z.array(
  z.object({
    iso_639_1: z.string().min(2).max(12),
    english_name: z.string().min(1),
    name: z.string().optional().default(""),
  }),
);

const personSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().min(1),
  profile_path: nullableText,
  character: nullableText,
  order: z.number().int().optional(),
  department: nullableText,
  job: nullableText,
});

const movieDetailsSchema = movieSummarySchema.extend({
  runtime: z.number().int().nullable().optional(),
  genres: z
    .array(z.object({ id: z.number().int(), name: z.string() }))
    .optional(),
  credits: z
    .object({
      cast: z.array(personSchema).optional(),
      crew: z.array(personSchema).optional(),
    })
    .optional(),
  videos: z
    .object({
      results: z
        .array(
          z.object({
            key: z.string(),
            site: z.string(),
            type: z.string(),
            official: z.boolean().optional(),
            name: z.string().optional(),
          }),
        )
        .optional(),
    })
    .optional(),
  release_dates: z
    .object({
      results: z
        .array(
          z.object({
            iso_3166_1: z.string(),
            release_dates: z
              .array(
                z.object({ certification: z.string().optional().default("") }),
              )
              .optional(),
          }),
        )
        .optional(),
    })
    .optional(),
});

export type TmdbMovieSummary = z.infer<typeof movieSummarySchema>;
export type TmdbMovieDetails = z.infer<typeof movieDetailsSchema>;
export type TmdbPerson = z.infer<typeof personSchema>;

export class TmdbRequestError extends Error {
  constructor() {
    super("TMDB request failed or returned invalid data.");
    this.name = "TmdbRequestError";
  }
}

export function isTmdbConfigured() {
  return Boolean(process.env.TMDB_API_KEY?.trim());
}

export function tmdbImageUrl(
  path: string | null | undefined,
  size: "w185" | "w342" | "w500" | "w780" = "w500",
) {
  if (!path || !/^\/[A-Za-z0-9_./-]+$/.test(path) || path.includes("..")) {
    return null;
  }
  return `https://image.tmdb.org/t/p/${size}${path}`;
}

async function tmdbGet(path: string, params: Record<string, string>) {
  const token = process.env.TMDB_API_KEY?.trim();
  if (!token) return null;
  const url = new URL(`https://api.themoviedb.org/3/${path}`);
  for (const [key, value] of Object.entries(params))
    url.searchParams.set(key, value);
  let response: Response;
  try {
    response = await fetch(url, {
      headers: { accept: "application/json", Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(7000),
      next: { revalidate: 1800 },
    });
  } catch {
    throw new TmdbRequestError();
  }
  if (!response.ok) throw new TmdbRequestError();
  try {
    return (await response.json()) as unknown;
  } catch {
    throw new TmdbRequestError();
  }
}

export async function searchTmdbMovies(query: string, region: string) {
  const json = await tmdbGet("search/movie", {
    query: query.slice(0, 100),
    include_adult: "false",
    language: "en-US",
    region,
    page: "1",
  });
  if (json === null) return null;
  const parsed = movieListSchema.safeParse(json);
  if (!parsed.success) throw new TmdbRequestError();
  return parsed.data.results.slice(0, 20);
}

export async function getTmdbMovieList(
  type: "now_playing" | "upcoming" | "popular",
  region: string,
) {
  const json = await tmdbGet(`movie/${type}`, {
    language: "en-US",
    region,
    page: "1",
  });
  if (json === null) return null;
  const parsed = movieListSchema.safeParse(json);
  if (!parsed.success) throw new TmdbRequestError();
  return parsed.data.results.slice(0, 20);
}

export async function getTmdbGenres() {
  const json = await tmdbGet("genre/movie/list", { language: "en-US" });
  if (json === null) return null;
  const parsed = genreListSchema.safeParse(json);
  if (!parsed.success) throw new TmdbRequestError();
  return parsed.data.genres;
}

export async function getTmdbLanguages() {
  const json = await tmdbGet("configuration/languages", {});
  if (json === null) return null;
  const parsed = languageListSchema.safeParse(json);
  if (!parsed.success) throw new TmdbRequestError();
  return parsed.data;
}

export async function getTmdbMovieDetails(tmdbId: number, region: string) {
  const json = await tmdbGet(`movie/${tmdbId}`, {
    language: "en-US",
    append_to_response: "credits,videos,release_dates",
  });
  if (json === null) return null;
  const parsed = movieDetailsSchema.safeParse(json);
  if (!parsed.success) throw new TmdbRequestError();
  const localRelease = parsed.data.release_dates?.results?.find(
    (release) => release.iso_3166_1 === region,
  );
  const certificate = localRelease?.release_dates
    ?.map(({ certification }) => certification.trim())
    .find(Boolean);
  const videos = parsed.data.videos?.results ?? [];
  const trailer =
    videos.find(
      (video) =>
        video.site === "YouTube" && video.type === "Trailer" && video.official,
    ) ??
    videos.find(
      (video) => video.site === "YouTube" && video.type === "Trailer",
    ) ??
    null;
  return { ...parsed.data, certificate: certificate ?? null, trailer };
}
