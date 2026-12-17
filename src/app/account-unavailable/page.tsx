import Link from "next/link";

export default function AccountUnavailablePage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#100f10] px-5 text-white">
      <section className="max-w-lg rounded-3xl border border-white/10 bg-[#191718] p-8">
        <h1 className="text-2xl font-semibold">Account access unavailable</h1>
        <p className="mt-3 text-sm leading-6 text-white/60">
          This account is not active in CineView. If you believe this is an
          error, contact support. You can sign out from the account menu.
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
