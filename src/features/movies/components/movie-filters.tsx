import { formatOptions } from "@/features/movies/lib/formats";

export function MovieFilters({
  query,
  genre,
  language,
  format,
  status,
  sort,
  city,
  genres,
  languages,
}: {
  query: string;
  genre: string;
  language: string;
  format: string;
  status: string;
  sort: string;
  city?: string;
  genres: { id: string; name: string; slug: string }[];
  languages: { id: string; code: string; englishName: string }[];
}) {
  return (
    <form
      action="/movies"
      className="mt-7 grid gap-3 rounded-2xl border border-white/[.08] bg-[#171516] p-4 sm:grid-cols-2 lg:grid-cols-[minmax(220px,1.4fr)_repeat(5,minmax(120px,1fr))_auto]"
    >
      {city && <input type="hidden" name="city" value={city} />}
      <label className="text-xs text-white/55">
        Search movies
        <input
          name="q"
          type="search"
          defaultValue={query}
          maxLength={100}
          placeholder="Title, cast, or genre"
          className="mt-1.5 h-10 w-full rounded-lg border border-white/10 bg-black/20 px-3 text-sm text-white outline-none focus:border-[#f15a60]"
        />
      </label>
      <label className="text-xs text-white/55">
        Genre
        <select
          name="genre"
          defaultValue={genre}
          className="mt-1.5 h-10 w-full rounded-lg border border-white/10 bg-[#100f10] px-3 text-sm text-white"
        >
          <option value="">All genres</option>
          {genres.map((item) => (
            <option key={item.id} value={item.slug}>
              {item.name}
            </option>
          ))}
        </select>
      </label>
      <label className="text-xs text-white/55">
        Language
        <select
          name="language"
          defaultValue={language}
          className="mt-1.5 h-10 w-full rounded-lg border border-white/10 bg-[#100f10] px-3 text-sm text-white"
        >
          <option value="">All languages</option>
          {languages.map((item) => (
            <option key={item.id} value={item.code}>
              {item.englishName}
            </option>
          ))}
        </select>
      </label>
      <label className="text-xs text-white/55">
        Projection format
        <select
          name="format"
          defaultValue={format}
          className="mt-1.5 h-10 w-full rounded-lg border border-white/10 bg-[#100f10] px-3 text-sm text-white"
        >
          <option value="">Any format</option>
          {formatOptions.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
      </label>
      <label className="text-xs text-white/55">
        Availability
        <select
          name="status"
          defaultValue={status}
          className="mt-1.5 h-10 w-full rounded-lg border border-white/10 bg-[#100f10] px-3 text-sm text-white"
        >
          <option value="all">All movies</option>
          <option value="now">Now showing</option>
          <option value="coming">Coming soon</option>
        </select>
      </label>
      <label className="text-xs text-white/55">
        Sort movies
        <select
          name="sort"
          defaultValue={sort}
          className="mt-1.5 h-10 w-full rounded-lg border border-white/10 bg-[#100f10] px-3 text-sm text-white"
        >
          <option value="">Release date</option>
          <option value="popular">Most popular</option>
        </select>
      </label>
      <button className="h-10 self-end rounded-lg bg-[#ed3b43] px-5 text-sm font-semibold text-white transition hover:bg-[#ff5158] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
        Apply
      </button>
    </form>
  );
}
