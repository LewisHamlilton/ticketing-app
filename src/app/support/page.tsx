import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { requireAuth } from "@/server/auth/authorization";
import { prisma } from "@/server/db/client";
import { SiteHeader } from "@/components/navigation/site-header";
import { createSupportCase, replyToSupportCase } from "./actions";

async function SupportContent({ searchParams }: PageProps<"/support">) {
  await connection();
  const user = await requireAuth("/support");
  const q = await searchParams;
  const cases = await prisma.supportCase.findMany({
    where: { userId: user.id },
    include: { messages: { orderBy: { createdAt: "asc" } } },
    orderBy: { updatedAt: "desc" },
  });
  const cities = await prisma.city.findMany({
    where: { isActive: true },
    select: { id: true, name: true, slug: true },
  });
  const selected = cases.find((c) => c.id === q.case) ?? cases[0];
  return (
    <main className="min-h-screen bg-[#100f10] text-white">
      <SiteHeader cities={cities} />
      <div className="mx-auto max-w-5xl px-5 py-12">
        <Link href="/" className="text-xs text-white/50">
          ← Home
        </Link>
        <h1 className="mt-5 text-4xl font-semibold">Customer support</h1>
        <p className="mt-2 text-sm text-white/55">
          Create a support case and follow replies here. Email or live chat
          integrations are not connected.
        </p>
        <div className="mt-8 grid gap-6 md:grid-cols-[.8fr_1.2fr]">
          <form
            action={createSupportCase}
            className="h-fit space-y-3 rounded-2xl border border-white/10 p-5"
          >
            <h2 className="font-semibold">Start a case</h2>
            <label className="block text-xs">
              Subject
              <input
                required
                name="subject"
                minLength={4}
                maxLength={160}
                className="mt-1 w-full rounded-lg bg-white/5 p-3"
              />
            </label>
            <label className="block text-xs">
              How can we help?
              <textarea
                required
                name="body"
                minLength={10}
                maxLength={4000}
                rows={5}
                className="mt-1 w-full rounded-lg bg-white/5 p-3"
              />
            </label>
            <button className="rounded-full bg-[#ed3b43] px-4 py-2 text-sm">
              Submit case
            </button>
          </form>
          <section className="space-y-3">
            {selected ? (
              <article className="rounded-2xl border border-white/10 p-5">
                <h2 className="font-semibold">{selected.subject}</h2>
                <p className="mt-1 text-xs text-white/50">
                  {selected.status.replaceAll("_", " ")}
                </p>
                <div className="mt-5 space-y-3">
                  {selected.messages.map((m) => (
                    <p key={m.id} className="rounded-xl bg-white/5 p-3 text-sm">
                      {m.body}
                      <span className="block pt-2 text-[10px] text-white/40">
                        {m.authorId === user.id ? "You" : "Support"} ·{" "}
                        {m.createdAt.toLocaleString()}
                      </span>
                    </p>
                  ))}
                </div>
                {selected.status === "OPEN" ||
                selected.status === "IN_PROGRESS" ? (
                  <form action={replyToSupportCase} className="mt-4 flex gap-2">
                    <input type="hidden" name="caseId" value={selected.id} />
                    <input
                      required
                      name="body"
                      minLength={2}
                      maxLength={4000}
                      placeholder="Add a message"
                      className="min-w-0 flex-1 rounded-lg bg-white/5 p-3 text-sm"
                    />
                    <button className="rounded-full border border-white/20 px-4 text-sm">
                      Reply
                    </button>
                  </form>
                ) : null}
              </article>
            ) : (
              <p className="rounded-2xl border border-dashed border-white/15 p-8 text-sm text-white/50">
                No support cases yet.
              </p>
            )}
            {cases.length > 1 && (
              <nav
                aria-label="Your support cases"
                className="flex flex-wrap gap-2"
              >
                {cases.map((c) => (
                  <Link
                    key={c.id}
                    href={`/support?case=${c.id}`}
                    className="rounded-full border border-white/10 px-3 py-2 text-xs"
                  >
                    {c.subject}
                  </Link>
                ))}
              </nav>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}

export default function SupportPage(props: PageProps<"/support">) {
  return (
    <Suspense
      fallback={
        <main
          className="min-h-screen bg-[#100f10] p-10 text-sm text-white/50"
          role="status"
        >
          Loading support…
        </main>
      }
    >
      <SupportContent {...props} />
    </Suspense>
  );
}
