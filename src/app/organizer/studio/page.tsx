import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { requireAuth } from "@/server/auth/authorization";
import { prisma } from "@/server/db/client";
import { Builder } from "@/features/admin/builder";
import { schema } from "@/features/admin/plan";

async function OrganizerStudioContent({
  searchParams,
}: PageProps<"/organizer/studio">) {
  await connection();
  const user = await requireAuth("/organizer/studio");
  const q = await searchParams;
  const hallId = typeof q.hall === "string" ? q.hall : "";
  const halls = await prisma.auditorium.findMany({
    where: {
      eventVenueId: { not: null },
      ...(user.role === "ADMIN"
        ? {}
        : { eventVenue: { organizers: { some: { userId: user.id } } } }),
    },
    include: { eventVenue: true },
  });
  const selected = halls.find((hall) => hall.id === hallId) ?? halls[0];
  const [categories, versions] = await Promise.all([
    prisma.seatCategory.findMany(),
    selected
      ? prisma.layoutVersion.findMany({
          where: { auditoriumId: selected.id },
          include: { layout: true },
          orderBy: { createdAt: "desc" },
        })
      : Promise.resolve([]),
  ]);
  const version = versions.find((item) => item.id === q.version);
  return (
    <main className="min-h-screen bg-[#0d0f14] p-5 text-white lg:p-10">
      <header className="mb-8">
        <Link href="/" className="font-bold">
          CineView 3D
        </Link>
        <h1 className="mt-5 text-3xl font-semibold">Event venue studio</h1>
        <p className="mt-2 text-sm text-white/55">
          Configure this venue’s assigned-seat layout. General-admission
          sessions use capacity inventory and do not require seats.
        </p>
      </header>
      {selected ? (
        <>
          <nav
            aria-label="Assigned venue auditoriums"
            className="mb-5 flex flex-wrap gap-2"
          >
            {halls.map((h) => (
              <Link
                key={h.id}
                className={`rounded-full border px-3 py-2 text-sm ${h.id === selected.id ? "border-red-400 text-white" : "border-white/15 text-white/55"}`}
                href={`/organizer/studio?hall=${h.id}`}
              >
                {h.eventVenue?.name} / {h.name}
              </Link>
            ))}
          </nav>
          <Builder
            key={version?.id ?? selected.id}
            halls={halls.map((h) => ({
              id: h.id,
              name: `${h.eventVenue?.name ?? "Event venue"} / ${h.name}`,
            }))}
            hall={selected.id}
            categories={categories.map(
              ({ id, name, colorHex, isAccessible }) => ({
                id,
                name,
                colorHex,
                isAccessible,
              }),
            )}
            initial={schema.safeParse(version?.blueprint).data ?? null}
          />
          <h2 className="mt-8 text-xl font-semibold">Layout versions</h2>
          <div className="mt-3 space-y-2">
            {versions
              .filter((v) => v.blueprint)
              .map((v) => (
                <Link
                  className="block rounded-xl border border-white/10 p-3 text-sm"
                  key={v.id}
                  href={`/organizer/studio?hall=${selected.id}&version=${v.id}`}
                >
                  {v.layout.name} v{v.version} · {v.status}
                </Link>
              ))}
          </div>
        </>
      ) : (
        <p className="rounded-xl border border-dashed border-white/15 p-8 text-white/55">
          No event venue layouts are assigned to this account. Ask an
          administrator to add your Clerk-linked account as a venue organizer.
        </p>
      )}
    </main>
  );
}
export default function OrganizerStudioPage(
  props: PageProps<"/organizer/studio">,
) {
  return (
    <Suspense
      fallback={
        <main className="p-10 text-white/50" role="status">
          Loading venue studio…
        </main>
      }
    >
      <OrganizerStudioContent {...props} />
    </Suspense>
  );
}
