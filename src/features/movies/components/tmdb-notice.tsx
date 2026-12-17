export function TmdbNotice({
  configured,
  unavailable = false,
}: {
  configured: boolean;
  unavailable?: boolean;
}) {
  return (
    <p
      className="mt-5 rounded-xl border border-white/[.08] bg-white/[.025] px-4 py-3 text-xs leading-5 text-white/55"
      role={unavailable ? "status" : undefined}
    >
      {unavailable
        ? "TMDB metadata is temporarily unavailable. Showing the CineView database catalogue instead."
        : configured
          ? "Movie descriptions, cast, artwork and ratings may include TMDB metadata. Only CineView database showtimes are bookable."
          : "Showing seeded CineView movie metadata. Add a TMDB read access token to enable live metadata; cinema showtimes always come from CineView."}
    </p>
  );
}
