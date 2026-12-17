import Link from "next/link";

export default function AuthUnavailablePage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#100f10] px-5 text-white">
      <section className="max-w-lg rounded-3xl border border-white/10 bg-[#191718] p-8">
        <h1 className="text-2xl font-semibold">Sign in is not configured</h1>
        <p className="mt-3 text-sm leading-6 text-white/60">
          This local installation needs fresh Clerk development keys before
          account pages can be used. Set them in the ignored{" "}
          <code>.env.local</code> file, restart Next.js, and try again.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex rounded-full bg-[#ed3b43] px-5 py-2.5 text-sm font-semibold"
        >
          Return home
        </Link>
      </section>
    </main>
  );
}
