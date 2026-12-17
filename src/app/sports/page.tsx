import { Suspense } from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/navigation/site-header";
import { SiteFooter } from "@/features/discovery/components/site-footer";
import { EmptyState } from "@/features/discovery/components/empty-state";
import { getDiscoveryData } from "@/features/discovery/lib/data";
async function SportsPageContent({ searchParams }: PageProps<"/sports">) {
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
        <h1 className="mt-8 text-4xl font-semibold">Sports</h1>
        <p className="mt-3 text-sm text-white/50">
          Live sports experiences in your city.
        </p>
        <div className="mt-10">
          <EmptyState title="No sports events seeded yet">
            This category is ready for real event listings. The current demo
            database has no sports events.
          </EmptyState>
        </div>
      </div>
      <SiteFooter />
    </main>
  );
}

export default function SportsPage(props: PageProps<"/sports">) {
  return (
    <Suspense
      fallback={
        <main
          className="min-h-screen bg-[#100f10] px-5 py-16 text-sm text-white/55"
          role="status"
        >
          Loading sports listings…
        </main>
      }
    >
      <SportsPageContent {...props} />
    </Suspense>
  );
}
