"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Clapperboard, MapPin, Search } from "lucide-react";
import { AuthControls } from "@/components/auth/auth-controls";

type City = { id: string; name: string; slug: string };

const navItems = [
  ["Movies", "/movies"],
  ["Cinemas", "/cinemas"],
  ["Events", "/events"],
  ["Concerts", "/concerts"],
  ["Comedy", "/comedy"],
  ["Sports", "/sports"],
  ["Plays", "/plays"],
  ["Workshops", "/workshops"],
  ["Offers", "/offers"],
] as const;

export function SiteHeader({
  cities,
  selectedCity,
}: {
  cities: City[];
  selectedCity?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  function changeCity(value: string) {
    const params = new URLSearchParams(window.location.search);
    if (value) params.set("city", value);
    else params.delete("city");
    router.push(`${pathname}?${params.toString()}`);
  }

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-[#100f10]/90 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-x-6 gap-y-3 px-5 py-3 sm:px-8 lg:flex-nowrap lg:px-12">
        <Link
          href="/"
          aria-label="CineView 3D home"
          className="flex shrink-0 items-center gap-2.5"
        >
          <span className="flex size-9 items-center justify-center rounded-xl bg-[#ed3b43] text-white shadow-[0_8px_24px_rgba(237,59,67,.24)]">
            <Clapperboard aria-hidden="true" className="size-[18px]" />
          </span>
          <span className="text-[13px] font-bold tracking-[.14em] text-white uppercase">
            CineView<span className="text-[#f15a60]"> 3D</span>
          </span>
        </Link>
        <nav
          aria-label="Main navigation"
          className="order-3 flex w-full items-center gap-5 overflow-x-auto pb-1 text-sm lg:order-2 lg:ml-5 lg:w-auto lg:pb-0"
        >
          {navItems.map(([label, href]) => (
            <Link
              key={href}
              href={href}
              aria-current={pathname === href ? "page" : undefined}
              className={`shrink-0 transition hover:text-white ${pathname === href ? "font-semibold text-white" : "text-white/55"}`}
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex min-w-0 items-center gap-2 sm:gap-3 lg:order-3">
          <label className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/[.035] px-3 py-2 text-xs text-white/65 sm:flex">
            <MapPin aria-hidden="true" className="size-3.5 text-[#f15a60]" />
            <span className="sr-only">Choose city</span>
            <select
              value={selectedCity ?? ""}
              onChange={(event) => changeCity(event.target.value)}
              aria-label="Choose city"
              className="max-w-[100px] bg-transparent text-xs text-white outline-none [&>option]:bg-[#171617]"
            >
              {cities.map((city) => (
                <option key={city.id} value={city.slug}>
                  {city.name}
                </option>
              ))}
            </select>
          </label>
          <form
            action="/search"
            role="search"
            className="hidden items-center rounded-full border border-white/10 bg-white/[.035] px-3 py-2 sm:flex"
          >
            <Search aria-hidden="true" className="mr-2 size-4 text-white/45" />
            <label htmlFor="global-search" className="sr-only">
              Search movies, cinemas and events
            </label>
            <input
              id="global-search"
              name="q"
              placeholder="Search movies, cinemas, events…"
              className="w-24 bg-transparent text-xs text-white outline-none placeholder:text-white/35 md:w-36 lg:w-44"
            />
            <input type="hidden" name="city" value={selectedCity ?? ""} />
          </form>
          <AuthControls />
        </div>
      </div>
      <div className="flex items-center gap-3 px-5 pb-3 sm:hidden">
        <label className="flex shrink-0 items-center gap-1.5 text-xs text-white/70">
          <MapPin aria-hidden="true" className="size-3.5 text-[#f15a60]" />
          <span className="sr-only">Choose city</span>
          <select
            value={selectedCity ?? ""}
            onChange={(event) => changeCity(event.target.value)}
            aria-label="Choose city"
            className="max-w-[95px] bg-transparent outline-none [&>option]:bg-[#171617]"
          >
            {cities.map((city) => (
              <option key={city.id} value={city.slug}>
                {city.name}
              </option>
            ))}
          </select>
        </label>
        <form
          action="/search"
          role="search"
          className="flex min-w-0 flex-1 items-center gap-2"
        >
          <Search aria-hidden="true" className="size-4 text-white/45" />
          <label htmlFor="mobile-search" className="sr-only">
            Search movies, cinemas and events
          </label>
          <input
            id="mobile-search"
            name="q"
            placeholder="Search movies, cinemas and events"
            className="w-full bg-transparent text-sm text-white outline-none placeholder:text-white/40"
          />
          <input type="hidden" name="city" value={selectedCity ?? ""} />
        </form>
      </div>
    </header>
  );
}
