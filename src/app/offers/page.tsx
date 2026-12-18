import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { prisma } from "@/server/db/client";
import { SiteHeader } from "@/components/navigation/site-header";
async function OffersContent() {
  await connection();
  const [cities, coupons] = await Promise.all([
    prisma.city.findMany({
      where: { isActive: true },
      select: { id: true, name: true, slug: true },
    }),
    prisma.coupon.findMany({
      where: {
        isActive: true,
        startsAt: { lte: new Date() },
        endsAt: { gte: new Date() },
      },
      orderBy: { endsAt: "asc" },
    }),
  ]);
  return (
    <main className="min-h-screen bg-[#100f10] text-white">
      <SiteHeader cities={cities} />
      <section className="mx-auto max-w-5xl px-5 py-14">
        <Link href="/" className="text-xs text-white/50">
          ← Home
        </Link>
        <h1 className="mt-5 text-4xl font-semibold">Offers and promotions</h1>
        <p className="mt-2 text-sm text-white/55">
          Coupons are checked again by the server during checkout. Promotions
          are subject to their stored dates and limits.
        </p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {coupons.map((c) => (
            <article
              key={c.id}
              className="rounded-2xl border border-white/10 p-5"
            >
              <p className="text-xs text-[#ff8186]">PROMOTION</p>
              <h2 className="mt-2 text-xl font-semibold">
                {c.description ?? "A CineView offer"}
              </h2>
              <code className="mt-3 inline-block rounded-lg bg-white/5 px-3 py-2">
                {c.code}
              </code>
              {c.percentageBasisPoints && (
                <p className="mt-2 text-sm text-white/55">
                  {(c.percentageBasisPoints / 100).toFixed(0)}% off eligible
                  bookings
                </p>
              )}
              <p className="mt-2 text-xs text-white/40">
                Valid until {c.endsAt.toLocaleDateString()}
              </p>
            </article>
          ))}
          {!coupons.length && (
            <p className="rounded-xl border border-dashed border-white/15 p-8 text-sm text-white/50">
              No active promotions.
            </p>
          )}
        </div>
      </section>
    </main>
  );
}

export default function OffersPage() {
  return (
    <Suspense
      fallback={
        <main
          className="min-h-screen bg-[#100f10] p-10 text-sm text-white/50"
          role="status"
        >
          Loading offers…
        </main>
      }
    >
      <OffersContent />
    </Suspense>
  );
}
