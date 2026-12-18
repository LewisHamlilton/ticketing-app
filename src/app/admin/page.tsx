import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import { requireAdmin } from "@/server/auth/authorization";
import { prisma as db } from "@/server/db/client";
import { AuditoriumFormat } from "@/generated/prisma/client";
import { Builder } from "@/features/admin/builder";
import { schema } from "@/features/admin/plan";
import { manage } from "./actions";
import "./studio.css";
const tabs = [
  "Overview",
  "Auditoriums",
  "Builder",
  "Schedule",
  "Pricing",
  "Movies",
  "Cinemas",
  "Bookings",
  "Refunds",
  "Concessions",
  "Coupons",
  "Users",
  "Audit",
  "Support",
  "Organizers",
];
type Props = PageProps<"/admin">;
async function Portal({ searchParams }: Props) {
  await connection();
  const admin = await requireAdmin();
  const q = await searchParams;
  const tab = tabs.find((t) => t === q.tab) ?? tabs[0];
  const [
    halls,
    venues,
    eventVenues,
    movies,
    eventsForSchedule,
    versions,
    categories,
    supportCases,
    organizers,
    usersForOrganizer,
  ] = await Promise.all([
    db.auditorium.findMany({
      where: {
        OR: [{ cinemaId: { not: null } }, { eventVenueId: { not: null } }],
      },
      include: { cinema: true, eventVenue: true },
    }),
    db.cinema.findMany(),
    db.eventVenue.findMany({ include: { city: true } }),
    db.movie.findMany({ orderBy: { title: "asc" } }),
    db.event.findMany({
      where: { status: "PUBLISHED" },
      orderBy: { title: "asc" },
    }),
    db.layoutVersion.findMany({
      include: { layout: { include: { auditorium: true } } },
      orderBy: { createdAt: "desc" },
    }),
    db.seatCategory.findMany(),
    db.supportCase.findMany({
      include: {
        user: true,
        messages: { orderBy: { createdAt: "desc" }, take: 1 },
      },
      orderBy: { updatedAt: "desc" },
      take: 100,
    }),
    db.eventVenueOrganizer.findMany({
      include: { eventVenue: true, user: true },
      orderBy: { createdAt: "desc" },
    }),
    db.user.findMany({
      where: { clerkUserId: { not: null }, status: "ACTIVE", deletedAt: null },
      orderBy: { email: "asc" },
    }),
  ]);
  const version = versions.find((v) => v.id === q.version);
  const field = (
    name: string,
    label: string,
    value: string | number | bigint | null = "",
    type = "text",
  ) => (
    <label>
      {label}
      <input
        required={name !== "synopsis"}
        name={name}
        type={type}
        defaultValue={String(value ?? "")}
      />
    </label>
  );
  const select = (
    name: string,
    values: { id: string; name: string }[],
    value?: string,
  ) => (
    <label>
      {name}
      <select required name={name} defaultValue={value}>
        {values.map((v) => (
          <option key={v.id} value={v.id}>
            {v.name}
          </option>
        ))}
      </select>
    </label>
  );
  const choices = (items: string[]) => items.map((id) => ({ id, name: id }));
  const active = (on = true) => (
    <label>
      <input name="active" type="checkbox" defaultChecked={on} /> Active
    </label>
  );
  const price = (n = 0n) => field("price", "Price · minor units", n, "number");
  const currency = (v = "SGD") => field("currency", "Currency", v);
  const form = (
    id: string,
    children: ReactNode,
    label = id ? "Save" : "Create",
  ) => (
    <form key={id} action={manage} className="record">
      <input type="hidden" name="tab" value={tab} />
      <input type="hidden" name="id" value={id} />
      {children}
      <button>{label}</button>
    </form>
  );
  const list = <T extends { id: string }>(
    items: T[],
    fields: (item?: T) => ReactNode,
  ) => (
    <>
      {form("", fields(), "Add new")}
      {items.map((item) => form(item.id, fields(item)))}
    </>
  );
  const versionName = (v: (typeof versions)[number]) =>
    v.layout.auditorium.name + " · " + v.layout.name + " v" + v.version;
  async function panel() {
    switch (tab) {
      case "Builder":
        return halls.length && categories.length ? (
          <>
            <Builder
              key={version?.id ?? String(q.hall)}
              halls={halls.map((h) => ({
                id: h.id,
                name:
                  (h.cinema?.name ?? h.eventVenue?.name ?? "Venue") +
                  " / " +
                  h.name,
              }))}
              hall={version?.auditoriumId ?? String(q.hall ?? halls[0].id)}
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
            <h2>Version library</h2>
            {versions
              .filter((v) => v.blueprint)
              .map((v) => (
                <Link
                  className="record"
                  key={v.id}
                  href={"/admin?tab=Builder&version=" + v.id}
                >
                  {versionName(v)} · {v.status} · Open copy →
                </Link>
              ))}
          </>
        ) : (
          <p>Create a cinema, auditorium and seat category first.</p>
        );
      case "Auditoriums":
        return list(halls, (h) => (
          <>
            {h ? (
              (h.cinema?.name ?? h.eventVenue?.name)
            ) : (
              <>
                <label>
                  Venue type
                  <select name="venueType" defaultValue="cinema">
                    <option value="cinema">Cinema</option>
                    <option value="event">Event venue</option>
                  </select>
                </label>
                <label>
                  Cinema
                  <select name="cinema" defaultValue={venues[0]?.id}>
                    {venues.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Event venue
                  <select name="eventVenue" defaultValue={eventVenues[0]?.id}>
                    {eventVenues.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name} · {v.city.name}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            )}
            {field("name", "Hall name", h?.name)}
            {field("code", "Unique code", h?.code)}
            {select(
              "format",
              choices(Object.values(AuditoriumFormat)),
              h?.format,
            )}
            {h && (
              <Link href={"/admin?tab=Builder&hall=" + h.id}>
                Design layout →
              </Link>
            )}
          </>
        ));
      case "Pricing":
        return (
          <>
            <p>Adjustments apply to future schedules in minor units.</p>
            {list(categories, (c) => (
              <>
                {field("name", "Category", c?.name)}
                {field("code", "Code", c?.code)}
                {field(
                  "price",
                  "Adjustment",
                  c?.priceAdjustmentMinor ?? 0,
                  "number",
                )}
              </>
            ))}
          </>
        );
      case "Movies":
        return list(movies, (m) => (
          <>
            {field("title", "Title", m?.title)}
            {field("slug", "Slug", m?.slug)}
            {field("minutes", "Minutes", m?.runtimeMinutes ?? 120, "number")}
            {field("synopsis", "Synopsis", m?.synopsis)}
          </>
        ));
      case "Cinemas": {
        const cities = await db.city.findMany();
        return list(venues, (v) => (
          <>
            {field("name", "Cinema", v?.name)}
            {select("city", cities, v?.cityId)}
            {field("slug", "Slug", v?.slug)}
            {field("address", "Address", v?.address)}
            {field("timezone", "Time zone", v?.timezone ?? "Asia/Singapore")}
            {active(v?.isActive)}
          </>
        ));
      }
      case "Schedule":
        return (
          <>
            {form(
              "",
              <>
                {select(
                  "version",
                  versions
                    .filter((v) => v.status === "PUBLISHED")
                    .map((v) => ({ id: v.id, name: versionName(v) })),
                )}
                <label>
                  Movie (optional)
                  <select name="movie" defaultValue="">
                    <option value="">No movie</option>
                    {movies.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.title}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Event (optional)
                  <select name="event" defaultValue="">
                    <option value="">No event</option>
                    {eventsForSchedule.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.title}
                      </option>
                    ))}
                  </select>
                </label>
                {field("start", "Start · UTC", "", "datetime-local")}
                {price(1500n)}
                {currency()}
              </>,
              "Schedule show",
            )}
            {(
              await db.showtime.findMany({
                include: { movie: true, event: true, auditorium: true },
                orderBy: { startsAt: "desc" },
              })
            ).map((s) => (
              <div className="record" key={s.id}>
                {s.movie?.title ?? s.event?.title} · {s.auditorium.name} ·{" "}
                {s.startsAt.toUTCString()} · {s.status}
                {s.status === "SCHEDULED" && (
                  <Link href={"/booking?showtimeId=" + s.id}>Book seats →</Link>
                )}
              </div>
            ))}
          </>
        );
      case "Concessions":
        return list(await db.foodItem.findMany(), (x) => (
          <>
            {x
              ? venues.find((v) => v.id === x.cinemaId)?.name
              : select("cinema", venues)}
            {field("name", "Item", x?.name)}
            {field("sku", "SKU", x?.sku)}
            {price(x?.priceMinor)}
            {currency(x?.currency)}
            {active(x?.isAvailable)}
          </>
        ));
      case "Coupons":
        return list(await db.coupon.findMany(), (x) => (
          <>
            {x ? (
              x.code + " · " + x.redeemedCount + " used"
            ) : (
              <>
                {field("code", "Code")}
                {field("discount", "Basis points", 1000, "number")}
                {field("end", "Expires UTC", "", "datetime-local")}
              </>
            )}
            {active(x?.isActive)}
          </>
        ));
      case "Users":
        return (
          await db.user.findMany({ where: { clerkUserId: { not: null } } })
        ).map((u) =>
          u.id === admin.id || u.status !== "ACTIVE" ? (
            <p key={u.id}>
              {u.name} · {u.role} · {u.status}
            </p>
          ) : (
            form(
              u.id,
              <>
                {u.email ?? u.name}
                {select("role", choices(["CUSTOMER", "ADMIN"]), u.role)}
              </>,
              "Change role",
            )
          ),
        );
      case "Audit":
        return (
          await db.auditLog.findMany({
            orderBy: { occurredAt: "desc" },
            take: 200,
          })
        ).map((a) => (
          <div className="record" key={a.id}>
            {a.occurredAt.toUTCString()} · {a.userId ?? "System"} · {a.action} ·{" "}
            {a.entityId}
          </div>
        ));
      case "Bookings":
        return (
          await db.booking.findMany({
            include: {
              showtime: { include: { movie: true } },
              items: { include: { ticket: true } },
            },
            orderBy: { createdAt: "desc" },
          })
        ).map((b) => (
          <div className="record" key={b.id}>
            {b.bookingReference} · {b.showtime.movie?.title} ·{" "}
            {b.items.map((x) => x.seatCodeSnapshot).join(", ")} · {b.status} ·{" "}
            {b.currency} {Number(b.totalMinor) / 100}
            {b.status === "CONFIRMED" && (
              <details>
                <summary>Cancel booking</summary>
                {form(
                  b.id,
                  "Release seats and request a full refund?",
                  "Confirm cancellation",
                )}
              </details>
            )}
          </div>
        ));
      case "Refunds":
        return (
          await db.refund.findMany({
            include: { payment: { include: { booking: true } } },
          })
        ).map((r) => (
          <div className="record" key={r.id}>
            {r.payment.booking.bookingReference} · {r.payment.provider} ·{" "}
            {r.currency} {Number(r.amountMinor) / 100} · {r.status}
            {r.status === "PENDING" && form(r.id, null, "Retry refund")}
          </div>
        ));
      case "Support":
        return supportCases.length ? (
          supportCases.map((c) => (
            <form key={c.id} action={manage} className="record">
              <input type="hidden" name="tab" value="Support" />
              <input type="hidden" name="id" value={c.id} />
              <strong>
                {c.subject} · {c.user.email ?? c.user.id}
              </strong>
              <span>
                {c.status} · {c.messages[0]?.body ?? ""}
              </span>
              <label>
                Status
                <select name="status" defaultValue={c.status}>
                  <option>OPEN</option>
                  <option>IN_PROGRESS</option>
                  <option>RESOLVED</option>
                  <option>CLOSED</option>
                </select>
              </label>
              <label>
                Reply
                <textarea name="reply" maxLength={4000} />
              </label>
              <button>Update case</button>
            </form>
          ))
        ) : (
          <p>No support cases yet.</p>
        );
      case "Organizers":
        return (
          <>
            <p>
              Grant a synchronized Clerk-linked account access to edit
              assigned-seat layouts for one event venue.
            </p>
            <form action={manage} className="record">
              <input type="hidden" name="tab" value="Organizers" />
              <input type="hidden" name="id" value="" />
              <label>
                Event venue
                <select name="eventVenue" required>
                  {eventVenues.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} · {v.city.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Clerk-linked user
                <select name="organizerUser" required>
                  {usersForOrganizer.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.email ?? u.name ?? u.id}
                    </option>
                  ))}
                </select>
              </label>
              <button>Grant venue access</button>
            </form>
            {organizers.map((o) => (
              <div className="record" key={`${o.eventVenueId}-${o.userId}`}>
                {o.eventVenue.name} · {o.user.email ?? o.user.id} ·{" "}
                <Link href="/organizer/studio">Open organizer studio</Link>
              </div>
            ))}
          </>
        );
      default: {
        const totals = await db.booking.groupBy({
          by: ["currency"],
          where: { status: "CONFIRMED" },
          _sum: { totalMinor: true },
          _count: true,
        });
        return (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              {[
                ["Cinemas", venues.length],
                ["Auditoriums", halls.length],
                [
                  "Upcoming shows",
                  await db.showtime.count({
                    where: {
                      startsAt: { gt: new Date() },
                      status: "SCHEDULED",
                    },
                  }),
                ],
                [
                  "Booked seats",
                  await db.showtimeSeat.count({ where: { status: "BOOKED" } }),
                ],
                [
                  "Pending refunds",
                  await db.refund.count({ where: { status: "PENDING" } }),
                ],
                ...totals.map((t) => [
                  t._count + " confirmed · " + t.currency,
                  Number(t._sum.totalMinor) / 100,
                ]),
              ].map(([label, value]) => (
                <article
                  key={label}
                  className="rounded-2xl border border-white/10 bg-[#191b22] p-6"
                >
                  {label}
                  <strong className="mt-3 block text-4xl">{value}</strong>
                </article>
              ))}
            </div>
            <Link className="record" href="/admin?tab=Auditoriums">
              Create an auditorium →
            </Link>
          </>
        );
      }
    }
  }
  const body = await panel();
  return (
    <main className="studio min-h-screen bg-[#0d0f14] p-5 text-white lg:p-10">
      <header className="mb-8 flex items-center gap-4">
        <Link href="/" className="text-xl font-bold">
          CineView <span className="text-red-400">3D</span>
        </Link>{" "}
        / Operations
      </header>
      <div className="grid gap-7 lg:grid-cols-[160px_1fr]">
        <nav className="flex flex-wrap gap-1 lg:flex-col">
          {tabs.map((t) => (
            <Link
              key={t}
              className={
                "rounded-xl px-4 py-2.5 text-sm " +
                (tab === t
                  ? "bg-red-600 text-white"
                  : "text-gray-300 hover:bg-white/10")
              }
              href={"/admin?tab=" + t}
            >
              {t}
            </Link>
          ))}
        </nav>
        <section className="min-w-0">
          <h1 className="mb-6 text-3xl font-semibold">
            {tab === "Builder" ? "Auditorium studio" : tab}
          </h1>
          {q.error ? (
            <p role="alert">
              Request unsuccessful. Check constraints, timing and current status
              before retrying.
            </p>
          ) : q.saved ? (
            <p role="status">
              Saved successfully.{" "}
              {typeof q.show === "string" && (
                <Link
                  href={"/booking?showtimeId=" + encodeURIComponent(q.show)}
                >
                  Open seat map →
                </Link>
              )}
            </p>
          ) : null}
          {Array.isArray(body) && !body.length ? "No records yet." : body}
        </section>
      </div>
    </main>
  );
}
export default function Admin(props: Props) {
  return (
    <Suspense fallback={<p role="status">Loading operations…</p>}>
      <Portal {...props} />
    </Suspense>
  );
}
