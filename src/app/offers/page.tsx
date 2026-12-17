import { Suspense } from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/navigation/site-header";
import { SiteFooter } from "@/features/discovery/components/site-footer";
import { EmptyState } from "@/features/discovery/components/empty-state";
import { getDiscoveryData } from "@/features/discovery/lib/data";
async function OffersPageContent({ searchParams }: PageProps<"/offers">) {
  const params = await searchParams;
  let data: Awaited<ReturnType<typeof getDiscoveryData>> | null = null;
  try {
    data = await getDiscoveryData(
      typeof params.city === "string" ? params.city : undefined,
    );
  } catch {
    /* render empty state */
  }
  return (
    <main className="min-h-screen bg-[#100f10] text-white">
      <SiteHeader cities={data?.cities ?? []} selectedCity={data?.city?.slug} />
      <div className="mx-auto min-h-[65vh] max-w-5xl px-5 py-16 sm:px-8">
        <Link href="/" className="text-xs text-white/45 hover:text-white">
          ← Home
        </Link>
        <h1 className="mt-8 text-4xl font-semibold">Offers</h1>
        <p className="mt-3 text-sm text-white/50">
          Current promotions from the CineView demo catalog.
        </p>
        <div className="mt-10">
          {data?.coupon ? (
            <article className="rounded-2xl border border-[#f15a60]/20 bg-[#211719] p-6">
              <p className="text-[10px] font-bold tracking-[.2em] text-[#ff787e] uppercase">
                Seeded demo offer
              </p>
              <h2 className="mt-3 text-2xl font-semibold">
                {Math.round((data.coupon.percentageBasisPoints ?? 0) / 100)}%
                off
              </h2>
              <p className="mt-2 text-sm text-white/55">
                Use{" "}
                <code className="rounded bg-black/30 px-2 py-1 text-white">
                  {data.coupon.code}
                </code>
                . This is seeded promotional data; checkout and coupon
                redemption are not available in this phase.
              </p>
            </article>
          ) : (
            <EmptyState title="No active offers">
              Offers will appear here when available.
            </EmptyState>
          )}
        </div>
      </div>
      <SiteFooter />
    </main>
  );
}

export default function OffersPage(props: PageProps<"/offers">) {
  return (
    <Suspense
      fallback={
        <main
          className="min-h-screen bg-[#100f10] px-5 py-16 text-sm text-white/55"
          role="status"
        >
          Loading current offers…
        </main>
      }
    >
      <OffersPageContent {...props} />
    </Suspense>
  );
}
