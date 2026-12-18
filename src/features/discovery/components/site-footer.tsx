import Link from "next/link";
import { Clapperboard } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-white/[.07] bg-[#0d0c0d]">
      <div className="mx-auto grid max-w-[1440px] gap-10 px-5 py-10 sm:px-8 md:grid-cols-[1.5fr_1fr_1fr] lg:px-12">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-bold tracking-[.14em] text-white"
          >
            <Clapperboard
              aria-hidden="true"
              className="size-4 text-[#ed3b43]"
            />
            CINEVIEW 3D
          </Link>
          <p className="mt-3 max-w-sm text-xs leading-5 text-white/40">
            A new way to explore the cinema experience. Demo listings use
            locally seeded content.
          </p>
        </div>
        <div>
          <h2 className="text-xs font-semibold text-white">Explore</h2>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-white/45">
            <Link href="/movies" className="hover:text-white">
              Movies
            </Link>
            <Link href="/events" className="hover:text-white">
              Events
            </Link>
            <Link href="/concerts" className="hover:text-white">
              Concerts
            </Link>
            <Link href="/comedy" className="hover:text-white">
              Comedy
            </Link>
            <Link href="/cinemas" className="hover:text-white">
              Cinemas
            </Link>
            <Link href="/sports" className="hover:text-white">
              Sports
            </Link>
            <Link href="/plays" className="hover:text-white">
              Plays
            </Link>
            <Link href="/workshops" className="hover:text-white">
              Workshops
            </Link>
          </div>
        </div>
        <div>
          <h2 className="text-xs font-semibold text-white">CineView</h2>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-white/45">
            <Link href="/offers" className="hover:text-white">
              Offers
            </Link>
            <Link href="/gift-vouchers" className="hover:text-white">
              Gift vouchers
            </Link>
            <Link href="/notifications" className="hover:text-white">
              Notifications
            </Link>
            <Link href="/organizer/studio" className="hover:text-white">
              Organizer studio
            </Link>
            <Link href="/support" className="hover:text-white">
              Customer support
            </Link>
            <Link href="/about" className="hover:text-white">
              About &amp; credits
            </Link>
            <Link href="/sign-in" className="hover:text-white">
              Sign in
            </Link>
            <Link href="/auditorium" className="hover:text-white">
              3D auditorium
            </Link>
          </div>
        </div>
      </div>
      <div className="border-t border-white/[.06] px-5 py-4 text-center text-[10px] text-white/30">
        © {new Date().getFullYear()} CineView 3D · Original demo experience
      </div>
    </footer>
  );
}
