import Link from "next/link";

export default function AuditoriumPage() {
  return (
    <main className="mx-auto max-w-3xl px-5 py-20 text-white">
      <h1 className="text-4xl font-semibold">Explore the auditorium in 3D</h1>
      <p className="my-5 max-w-lg text-white/75">
        Choose a movie and showtime, then open the 3D view to explore its
        auditorium, select seats, or preview the screen from your seat.
      </p>
      <div className="flex flex-wrap gap-4">
        <Link
          className="rounded-lg bg-[#b62632] px-4 py-3 font-semibold"
          href="/movies"
        >
          Browse movies
        </Link>
        {process.env.NODE_ENV === "development" && (
          <Link
            className="rounded-lg border border-white/25 px-4 py-3"
            href="/dev/auditorium"
          >
            Open the development lab
          </Link>
        )}
      </div>
    </main>
  );
}
