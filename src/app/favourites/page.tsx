import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { SiteHeader } from "@/components/navigation/site-header";
import { SiteFooter } from "@/features/discovery/components/site-footer";
import { requireAuth } from "@/server/auth/authorization";
import { prisma } from "@/server/db/client";

async function FavouritesContent() {
  await connection();
  const user = await requireAuth("/favourites");
  const [favourites, cities] = await Promise.all([
    prisma.favourite.findMany({
      where: { userId: user.id, movieId: { not: null } },
      orderBy: { createdAt: "desc" },
      include: { movie: { include: { genres: { include: { genre: true } } } } },
    }),
    prisma.city.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, slug: true },
    }),
  ]);
  const movies = favourites.flatMap(({ movie }) => (movie ? [movie] : []));
  return (
    <main className="min-h-screen bg-[#100f10] text-white">
      <SiteHeader cities={cities} selectedCity="singapore" />
      <div className="mx-auto min-h-[65vh] max-w-[1440px] px-5 py-12 sm:px-8 lg:px-12">
        <p className="text-[10px] font-semibold tracking-[.2em] text-[#f36c71] uppercase">
          Your collection
        </p>
        <h1 className="mt-2 text-4xl font-semibold tracking-[-.05em]">
          Favourites
        </h1>
        {movies.length ? (
          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {movies.map((movie) => (
              <Link
                key={movie.id}
                href={`/movies/${movie.slug}`}
                className="group"
              >
                <div className="relative aspect-[.69] overflow-hidden rounded-2xl bg-[#211d1e]">
                  {movie.posterPath && (
                    <Image
                      src={movie.posterPath}
                      alt={`${movie.title} poster`}
                      fill
                      sizes="(max-width: 640px) 45vw, 220px"
                      className="object-cover transition group-hover:scale-[1.03]"
                    />
                  )}
                </div>
                <h2 className="mt-3 font-medium group-hover:text-[#ff7a7e]">
                  {movie.title}
                </h2>
                <p className="mt-1 text-xs text-white/45">
                  {movie.genres.map(({ genre }) => genre.name).join(" · ")}
                </p>
              </Link>
            ))}
          </div>
        ) : (
          <p className="mt-6 rounded-2xl border border-dashed border-white/10 p-6 text-sm text-white/50">
            No favourite movies yet. Save a movie from its details page and it
            will appear here.
          </p>
        )}
      </div>
      <SiteFooter />
    </main>
  );
}

export default function FavouritesPage() {
  return (
    <Suspense
      fallback={
        <main
          className="min-h-screen px-5 py-16 text-sm text-white/55"
          role="status"
        >
          Loading favourites…
        </main>
      }
    >
      <FavouritesContent />
    </Suspense>
  );
}
