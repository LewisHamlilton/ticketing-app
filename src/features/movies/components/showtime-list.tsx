import Link from "next/link";
import { displayFormat } from "@/features/movies/lib/formats";

function price(amountMinor: bigint, currency: string) {
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(Number(amountMinor) / 100);
}

export function ShowtimeList({
  showtimes,
  emptyMessage = "No CineView showtimes are scheduled for this date.",
}: {
  showtimes: {
    id: string;
    startsAt: Date;
    basePriceMinor: bigint;
    currency: string;
    format: Parameters<typeof displayFormat>[0];
    customFormatLabel: string | null;
    language?: { englishName: string } | null;
    auditorium: {
      name: string;
      customFormatLabel: string | null;
      cinema: {
        name: string;
        slug: string;
        timezone: string;
      };
    };
  }[];
  emptyMessage?: string;
}) {
  if (!showtimes.length) {
    return (
      <p className="rounded-xl border border-dashed border-white/10 px-4 py-5 text-sm text-white/45">
        {emptyMessage}
      </p>
    );
  }
  return (
    <div className="flex flex-wrap gap-2">
      {showtimes.map((showtime) => (
        <Link
          key={showtime.id}
          href={`/booking?showtimeId=${encodeURIComponent(showtime.id)}`}
          className="group min-w-28 rounded-xl border border-white/10 bg-white/[.035] px-3 py-2.5 transition hover:border-[#ed3b43]/55 hover:bg-[#ed3b43]/[.08] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f15a60]"
          aria-label={`Select ${new Intl.DateTimeFormat("en", { timeStyle: "short", timeZone: showtime.auditorium.cinema.timezone }).format(showtime.startsAt)} at ${showtime.auditorium.cinema.name}, ${displayFormat(showtime.format, showtime.customFormatLabel ?? showtime.auditorium.customFormatLabel)}, from ${price(showtime.basePriceMinor, showtime.currency)}`}
        >
          <span className="block text-sm font-semibold text-white">
            {new Intl.DateTimeFormat("en", {
              timeStyle: "short",
              timeZone: showtime.auditorium.cinema.timezone,
            }).format(showtime.startsAt)}
          </span>
          <span className="mt-1 block text-[10px] text-white/45">
            {displayFormat(
              showtime.format,
              showtime.customFormatLabel ??
                showtime.auditorium.customFormatLabel,
            )}
            {showtime.language ? ` · ${showtime.language.englishName}` : ""}
          </span>
          <span className="mt-1 block text-[10px] text-[#ff9a9e]">
            From {price(showtime.basePriceMinor, showtime.currency)}
          </span>
        </Link>
      ))}
    </div>
  );
}
