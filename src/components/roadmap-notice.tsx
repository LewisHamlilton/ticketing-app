import Link from "next/link";

export function RoadmapNotice({
  title,
  phase,
}: {
  title: string;
  phase: string;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-16">
      <section className="max-w-lg rounded-3xl border border-white/10 bg-white/[0.035] p-8 text-center sm:p-10">
        <p className="text-xs font-medium tracking-[0.2em] text-amber-300 uppercase">
          {phase}
        </p>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-white">
          {title}
        </h1>
        <p className="mt-4 text-sm leading-6 text-slate-400">
          This experience is planned and is not available in the Phase 1
          foundation preview.
        </p>
        <Link
          href="/"
          className="mt-7 inline-flex rounded-full border border-white/15 px-5 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-white/[0.06] focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:outline-none"
        >
          Return to CineView
        </Link>
      </section>
    </main>
  );
}
