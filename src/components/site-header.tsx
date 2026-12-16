import Link from "next/link";
import { Clapperboard } from "lucide-react";
import { Button } from "@/components/ui/button";

export function SiteHeader() {
  return (
    <header className="relative z-20 border-b border-white/[0.07]">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6 sm:px-10 lg:px-16">
        <Link
          href="/"
          aria-label="CineView 3D home"
          className="flex items-center gap-3"
        >
          <span className="flex size-9 items-center justify-center rounded-xl bg-amber-300 text-slate-950">
            <Clapperboard aria-hidden="true" className="size-[18px]" />
          </span>
          <span className="text-sm font-semibold tracking-[0.16em] text-white uppercase">
            CineView<span className="text-amber-300"> 3D</span>
          </span>
        </Link>
        <nav
          aria-label="Main navigation"
          className="flex items-center gap-4 sm:gap-7"
        >
          <Link
            className="hidden text-sm text-slate-400 transition hover:text-white sm:inline"
            href="/movies"
          >
            Discover
          </Link>
          <Button
            render={<Link href="/sign-in" />}
            variant="outline"
            size="sm"
            className="h-9 rounded-full border-white/15 bg-white/[0.03] px-4 text-slate-200 hover:bg-white/[0.08]"
          >
            Sign in
          </Button>
        </nav>
      </div>
    </header>
  );
}
