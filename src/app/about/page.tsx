import Link from "next/link";
import Image from "next/image";
import { SiteHeader } from "@/components/navigation/site-header";
import { SiteFooter } from "@/features/discovery/components/site-footer";
import { prisma } from "@/server/db/client";

export default async function AboutPage() {
  const cities = await prisma.city
    .findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, slug: true },
    })
    .catch(() => []);
  return (
    <main className="min-h-screen bg-[#100f10] text-white">
      <SiteHeader cities={cities} selectedCity="singapore" />
      <article className="mx-auto min-h-[60vh] max-w-3xl px-5 py-16 sm:px-8">
        <p className="text-[10px] font-semibold tracking-[.2em] text-[#f36c71] uppercase">
          About &amp; credits
        </p>
        <h1 className="mt-2 text-4xl font-semibold tracking-[-.05em]">
          CineView 3D
        </h1>
        <p className="mt-4 text-sm leading-7 text-white/60">
          CineView is a movie and cinema discovery experience. Movie metadata,
          artwork, and ratings may be supplied by The Movie Database (TMDB).
          Cinema schedules, ticket prices, and seat inventory are maintained
          separately by CineView.
        </p>
        <section className="mt-8 rounded-2xl border border-white/[.08] bg-[#171516] p-5">
          <h2 className="font-semibold">TMDB attribution</h2>
          <Link
            href="https://www.themoviedb.org"
            target="_blank"
            rel="noreferrer"
            className="mt-2 inline-flex items-center rounded-md bg-white p-2"
          >
            <Image
              src="https://www.themoviedb.org/assets/v4/logos/v2/blue_short-8e7b30f73a4020692ccca9c88bafe5dcb6f8a62a4c6bc55cd9ba82bb2cd95f6c.svg"
              alt="TMDB"
              width={92}
              height={32}
            />
          </Link>
          <p className="mt-3 text-sm leading-6 text-white/65">
            This product uses the TMDB API but is not endorsed or certified by
            TMDB.
          </p>
          <p className="mt-2 text-xs leading-5 text-white/45">
            See the{" "}
            <Link
              href="https://www.themoviedb.org/about/logos-attribution"
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-2 hover:text-white"
            >
              official TMDB logo and attribution guidance
            </Link>
            . Before a commercial launch, obtain any licensing required for
            commercial use of TMDB data or images.
          </p>
        </section>
        <p className="mt-8 text-xs text-white/40">
          <Link
            href="/movies"
            className="underline underline-offset-2 hover:text-white"
          >
            Explore movies
          </Link>{" "}
          ·{" "}
          <Link
            href="/cinemas"
            className="underline underline-offset-2 hover:text-white"
          >
            Find cinemas
          </Link>
        </p>
      </article>
      <SiteFooter />
    </main>
  );
}
