"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-slate-950 px-6 text-white">
        <main className="max-w-md text-center">
          <h1 className="text-3xl font-semibold">
            CineView is having trouble.
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-300">
            Reload this experience to try again.
          </p>
          <button
            className="mt-7 rounded-full bg-amber-300 px-5 py-2.5 text-sm font-semibold text-slate-950"
            onClick={reset}
          >
            Reload experience
          </button>
        </main>
      </body>
    </html>
  );
}
