import Link from "next/link";

export function FilterChips({
  genres,
  selectedGenre,
  query,
  city,
}: {
  genres: string[];
  selectedGenre?: string;
  query: string;
  city?: string;
}) {
  function href(genre?: string) {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (city) params.set("city", city);
    if (genre) params.set("genre", genre);
    const search = params.toString();
    return `/movies${search ? `?${search}` : ""}`;
  }
  return (
    <nav
      aria-label="Filter movies by genre"
      className="mt-5 flex flex-wrap gap-2"
    >
      <Link
        href={href()}
        aria-current={!selectedGenre ? "page" : undefined}
        className={`rounded-full border px-3 py-1.5 text-xs transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f15a60] ${!selectedGenre ? "border-[#ed3b43]/50 bg-[#ed3b43]/15 text-white" : "border-white/10 text-white/55 hover:border-white/25 hover:text-white"}`}
      >
        All genres
      </Link>
      {genres.map((genre) => {
        const selected = genre.toLowerCase() === selectedGenre?.toLowerCase();
        return (
          <Link
            key={genre}
            href={href(genre)}
            aria-current={selected ? "page" : undefined}
            className={`rounded-full border px-3 py-1.5 text-xs transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f15a60] ${selected ? "border-[#ed3b43]/50 bg-[#ed3b43]/15 text-white" : "border-white/10 text-white/55 hover:border-white/25 hover:text-white"}`}
          >
            {genre}
          </Link>
        );
      })}
    </nav>
  );
}
