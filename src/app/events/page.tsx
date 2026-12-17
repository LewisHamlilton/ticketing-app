import { Suspense } from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/navigation/site-header";
import { SiteFooter } from "@/features/discovery/components/site-footer";
import { EventCard } from "@/features/discovery/components/event-card";
import { EmptyState } from "@/features/discovery/components/empty-state";
import { getDiscoveryData } from "@/features/discovery/lib/data";

async function EventsPageContent({ searchParams }: PageProps<"/events">) {
  const params = await searchParams;
  let data: Awaited<ReturnType<typeof getDiscoveryData>> | null = null;
  try {
    data = await getDiscoveryData(
      typeof params.city === "string" ? params.city : undefined,
    );
  } catch {
    /* Keep a useful retry state while the database is unavailable. */
  }
  return (
    <main className="min-h-screen bg-[#100f10] text-white">
      <SiteHeader cities={data?.cities ?? []} selectedCity={data?.city?.slug} />
      <div className="mx-auto min-h-[65vh] max-w-[1440px] px-5 py-12 sm:px-8 sm:py-16 lg:px-12">
        <Link href="/" className="text-xs text-white/45 hover:text-white">
          ← Home
        </Link>
        <p className="mt-8 text-[10px] font-semibold tracking-[.2em] text-[#f36c71] uppercase">
          Live, together
        </p>
        <h1 className="mt-2 text-4xl font-semibold tracking-[-.05em] sm:text-5xl">
          Events near you
        </h1>
        <p className="mt-3 text-sm text-white/50">
          Published event listings with upcoming showtimes.
        </p>
        {data?.events.length ? (
          <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {data.events.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        ) : (
          <div className="mt-10">
            <EmptyState
              title={
                data
                  ? "No events in this city yet"
                  : "Events temporarily unavailable"
              }
            >
              {data
                ? "Published events with future showtimes will appear here."
                : "Start PostgreSQL and refresh to load seeded events."}
            </EmptyState>
          </div>
        )}
      </div>
      <SiteFooter />
    </main>
  );
}

export default function EventsPage(props: PageProps<"/events">) {
  return (
    <Suspense
      fallback={
        <main
          className="min-h-screen bg-[#100f10] px-5 py-16 text-sm text-white/55"
          role="status"
        >
          Loading seeded events…
        </main>
      }
    >
      <EventsPageContent {...props} />
    </Suspense>
  );
}
