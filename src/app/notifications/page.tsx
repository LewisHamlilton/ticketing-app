import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { requireAuth } from "@/server/auth/authorization";
import { prisma } from "@/server/db/client";
import { SiteHeader } from "@/components/navigation/site-header";
import { markNotificationRead } from "./actions";
async function NotificationsContent() {
  await connection();
  const user = await requireAuth("/notifications");
  const [cities, items] = await Promise.all([
    prisma.city.findMany({
      where: { isActive: true },
      select: { id: true, name: true, slug: true },
    }),
    prisma.notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
  ]);
  return (
    <main className="min-h-screen bg-[#100f10] text-white">
      <SiteHeader cities={cities} />
      <section className="mx-auto max-w-3xl px-5 py-12">
        <Link href="/" className="text-xs text-white/50">
          ← Home
        </Link>
        <h1 className="mt-5 text-4xl font-semibold">Notifications</h1>
        <p className="mt-2 text-sm text-white/50">
          In-app updates. Email and push delivery depend on external services
          not configured here.
        </p>
        <div className="mt-7 space-y-3">
          {items.length ? (
            items.map((n) => (
              <article
                key={n.id}
                className="rounded-2xl border border-white/10 p-5"
              >
                <div className="flex justify-between gap-4">
                  <h2 className="font-medium">{n.title}</h2>
                  {!n.readAt && (
                    <form action={markNotificationRead}>
                      <input type="hidden" name="id" value={n.id} />
                      <button className="text-xs text-[#ff8186]">
                        Mark read
                      </button>
                    </form>
                  )}
                </div>
                <p className="mt-2 text-sm text-white/60">{n.body}</p>
                <time className="mt-3 block text-[10px] text-white/35">
                  {n.createdAt.toLocaleString()}
                </time>
              </article>
            ))
          ) : (
            <p className="rounded-xl border border-dashed border-white/15 p-8 text-sm text-white/50">
              You’re all caught up.
            </p>
          )}
        </div>
      </section>
    </main>
  );
}

export default function NotificationsPage() {
  return (
    <Suspense
      fallback={
        <main
          className="min-h-screen bg-[#100f10] p-10 text-sm text-white/50"
          role="status"
        >
          Loading notifications…
        </main>
      }
    >
      <NotificationsContent />
    </Suspense>
  );
}
