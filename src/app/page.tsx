import Link from "next/link";
import { ArrowDown, ArrowRight, Armchair, Orbit, ScanEye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteHeader } from "@/components/site-header";

const rows = [8, 9, 10, 11, 12];

export default function Home() {
  return (
    <main className="overflow-hidden">
      <SiteHeader />

      <section className="relative mx-auto grid min-h-[calc(100svh-5rem)] max-w-7xl items-center gap-12 px-6 py-16 sm:px-10 lg:grid-cols-[1.03fr_0.97fr] lg:px-16 lg:py-20">
        <div className="relative z-10 max-w-2xl">
          <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.035] px-3 py-1.5 text-xs font-medium tracking-[0.14em] text-amber-200 uppercase">
            <span className="size-1.5 rounded-full bg-amber-300 shadow-[0_0_14px_2px_rgba(252,211,77,0.65)]" />
            Your next night out, in view
          </p>
          <h1 className="max-w-xl text-5xl leading-[0.99] font-semibold tracking-[-0.055em] text-white sm:text-6xl lg:text-7xl">
            Find the seat that feels like{" "}
            <span className="text-amber-300">yours.</span>
          </h1>
          <p className="mt-7 max-w-lg text-base leading-7 text-slate-300 sm:text-lg">
            Movie night starts before the lights go down. Explore the room,
            compare your view, and make the whole experience part of the story.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Button
              render={<Link href="/movies" />}
              size="lg"
              className="h-12 rounded-full px-6 text-sm font-semibold"
            >
              Explore the experience{" "}
              <ArrowRight aria-hidden="true" className="ml-1" />
            </Button>
            <Link
              href="#how-it-works"
              className="inline-flex h-12 items-center gap-2 rounded-full px-5 text-sm font-medium text-slate-300 transition hover:text-white focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:outline-none"
            >
              See how it works{" "}
              <ArrowDown aria-hidden="true" className="size-4" />
            </Link>
          </div>
          <p className="mt-6 text-xs text-slate-500">
            Early access preview · Booking and 3D previews are coming in later
            phases
          </p>
        </div>

        <div
          role="img"
          aria-label="Illustrative cinema seating preview, not an interactive seat map"
          className="relative mx-auto flex aspect-[1.08/1] w-full max-w-[34rem] items-center justify-center"
        >
          <div className="absolute inset-[8%] rounded-full bg-indigo-500/10 blur-3xl" />
          <div className="absolute top-[12%] left-1/2 h-px w-[62%] -translate-x-1/2 bg-gradient-to-r from-transparent via-amber-200/80 to-transparent shadow-[0_0_34px_6px_rgba(251,191,36,0.18)]" />
          <div className="absolute top-[8%] left-1/2 -translate-x-1/2 text-[10px] tracking-[0.4em] text-amber-100/60 uppercase">
            screen
          </div>
          <div className="relative mt-6 w-[90%] space-y-3 [perspective:600px]">
            {rows.map((seatCount, rowIndex) => (
              <div
                key={rowIndex}
                className="flex justify-center gap-2 sm:gap-3"
                style={{
                  transform: `scale(${0.76 + rowIndex * 0.055}) translateY(${rowIndex * 2}px)`,
                }}
              >
                {Array.from({ length: seatCount }, (_, seatIndex) => (
                  <span
                    key={seatIndex}
                    aria-hidden="true"
                    className="h-4 w-5 rounded-t-md rounded-b-[6px] border border-indigo-100/15 bg-gradient-to-b from-indigo-200/25 to-indigo-400/10 shadow-[0_5px_12px_rgba(99,102,241,0.08)] sm:h-5 sm:w-6"
                  />
                ))}
              </div>
            ))}
          </div>
          <div className="absolute right-[12%] bottom-[21%] flex items-center gap-2 rounded-full border border-amber-100/20 bg-slate-950/80 px-3 py-2 text-xs text-amber-100 shadow-2xl shadow-amber-500/10 backdrop-blur">
            <span className="size-2 rounded-full bg-amber-300" />
            Your view, considered
          </div>
          <div className="absolute bottom-[7%] left-[8%] text-[10px] tracking-[0.24em] text-slate-600 uppercase">
            seating preview · concept
          </div>
        </div>
      </section>

      <section
        id="how-it-works"
        className="border-y border-white/[0.07] bg-white/[0.018]"
      >
        <div className="mx-auto max-w-7xl px-6 py-16 sm:px-10 lg:px-16 lg:py-20">
          <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-medium tracking-[0.2em] text-amber-300 uppercase">
                A better point of view
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                More than a ticket.
              </h2>
            </div>
            <p className="max-w-md text-sm leading-6 text-slate-400">
              We’re building the details that make choosing a night out feel as
              good as going.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            <FeatureCard
              icon={<Armchair aria-hidden="true" className="size-5" />}
              title="Choose with confidence"
              description="Compare seating options with a clear, accessible map built around your preferences."
              phase="Seat selection · Phase 3"
            />
            <FeatureCard
              icon={<Orbit aria-hidden="true" className="size-5" />}
              title="Explore the room"
              description="Move through a cinema auditorium and see how its layout comes together."
              phase="3D auditorium · Phase 4"
            />
            <FeatureCard
              icon={<ScanEye aria-hidden="true" className="size-5" />}
              title="Preview your perspective"
              description="Get a first-person sense of your view before you decide where to sit."
              phase="Seat preview · Phase 4"
            />
          </div>
        </div>
      </section>

      <footer className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-8 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-10 lg:px-16">
        <Link href="/" className="font-semibold tracking-wide text-slate-300">
          CINEVIEW 3D
        </Link>
        <p>Planning preview · No tickets are available yet</p>
      </footer>
    </main>
  );
}

function FeatureCard({
  icon,
  title,
  description,
  phase,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  phase: string;
}) {
  return (
    <article className="rounded-2xl border border-white/[0.08] bg-slate-950/35 p-6 transition hover:border-amber-200/20 hover:bg-white/[0.035]">
      <div className="mb-7 flex size-10 items-center justify-center rounded-xl border border-amber-200/15 bg-amber-200/[0.07] text-amber-200">
        {icon}
      </div>
      <h3 className="text-lg font-medium text-white">{title}</h3>
      <p className="mt-2 min-h-12 text-sm leading-6 text-slate-400">
        {description}
      </p>
      <p className="mt-5 text-[11px] font-medium tracking-wide text-amber-200/70 uppercase">
        {phase}
      </p>
    </article>
  );
}
