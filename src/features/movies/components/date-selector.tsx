import Link from "next/link";
import { formatDateLabel } from "@/features/movies/lib/dates";

export function DateSelector({
  basePath,
  dates,
  selectedDate,
  city,
  movie,
}: {
  basePath: string;
  dates: string[];
  selectedDate: string;
  city?: string;
  movie?: string;
}) {
  return (
    <nav
      aria-label="Select showtime date"
      className="flex gap-2 overflow-x-auto py-2"
    >
      {dates.map((date) => {
        const params = new URLSearchParams({ date });
        if (city) params.set("city", city);
        if (movie) params.set("movie", movie);
        const selected = date === selectedDate;
        return (
          <Link
            key={date}
            href={`${basePath}?${params.toString()}`}
            aria-current={selected ? "date" : undefined}
            className={`min-w-20 rounded-xl border px-3 py-2 text-center text-xs transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f15a60] ${selected ? "border-[#ed3b43]/60 bg-[#ed3b43]/15 text-white" : "border-white/10 bg-white/[.025] text-white/55 hover:border-white/25 hover:text-white"}`}
          >
            {formatDateLabel(date)}
          </Link>
        );
      })}
    </nav>
  );
}
