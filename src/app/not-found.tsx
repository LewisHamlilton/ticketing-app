import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-16">
      <section className="text-center">
        <p className="text-xs font-medium tracking-[0.2em] text-amber-300 uppercase">
          404 · Page not found
        </p>
        <h1 className="mt-4 text-3xl font-semibold text-white">
          This page isn’t on the marquee.
        </h1>
        <Link
          className="mt-7 inline-flex rounded-full border border-white/15 px-5 py-2.5 text-sm text-slate-200 hover:bg-white/[0.06]"
          href="/"
        >
          Back to home
        </Link>
      </section>
    </main>
  );
}
