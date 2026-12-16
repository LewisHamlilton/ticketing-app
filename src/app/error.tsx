"use client";

import { useEffect } from "react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Application route error", error.digest ?? "unhandled");
  }, [error.digest]);

  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-16">
      <section className="max-w-md text-center">
        <p className="text-xs font-medium tracking-[0.2em] text-amber-300 uppercase">
          Something went wrong
        </p>
        <h1 className="mt-4 text-3xl font-semibold text-white">
          That page hit a snag.
        </h1>
        <p className="mt-3 text-sm leading-6 text-slate-400">
          Try loading the page again. Your booking state has not been submitted.
        </p>
        <button
          className="mt-7 rounded-full bg-amber-300 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-amber-200 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
          onClick={reset}
        >
          Try again
        </button>
      </section>
    </main>
  );
}
