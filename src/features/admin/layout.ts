import { randomUUID } from "node:crypto";
import type { Prisma } from "@/generated/prisma/client";
import { schema, validate, materialize } from "./plan";
type Tx = Prisma.TransactionClient;
export async function saveLayout(
  tx: Tx,
  auditoriumId: string,
  raw: string,
  publish: boolean,
) {
  const p = schema.parse(JSON.parse(raw));
  const categories = await tx.seatCategory.findMany();
  validate(p, categories);
  const l = materialize(p, categories).layout;
  const layout = await tx.auditoriumLayout.upsert({
    where: { auditoriumId_name: { auditoriumId, name: "Studio" } },
    create: { auditoriumId, name: "Studio" },
    update: { updatedAt: new Date() },
    include: { versions: { orderBy: { version: "desc" }, take: 1 } },
  });
  const arc = p.arc || (p.panorama ? 30 : null);
  const v = await tx.layoutVersion.create({
    data: {
      layoutId: layout.id,
      auditoriumId,
      version: (layout.versions[0]?.version ?? 0) + 1,
      blueprint: p,
      status: publish ? "PUBLISHED" : "DRAFT",
      publishedAt: publish ? new Date() : null,
      widthMeters: p.width,
      heightMeters: p.height,
      depthMeters: p.depth,
      screenGeometry: l.screen.geometry,
      screenWidthMeters: p.screenWidth,
      screenHeightMeters: p.screenHeight,
      screenCenterXMeters: 0,
      screenCenterYMeters: l.screen.centerYMeters!,
      screenCenterZMeters: 0.8,
      screenArcDegrees: arc,
      screenCurvatureRadiusMeters: arc
        ? p.screenWidth / (2 * Math.sin((arc * Math.PI) / 360))
        : null,
      aisles: {
        create: l.aisles.map((a) => ({
          label: a.label,
          widthMeters: a.widthMeters,
          points: {
            create: a.points.map((pt, sortOrder) => ({
              ...pt,
              sortOrder,
              yMeters: 0,
            })),
          },
        })),
      },
      rows: {
        create: l.rows.map((r) => ({
          label: r.label,
          sortOrder: r.sortOrder,
          elevationYMeters: r.elevationMeters!,
          rakeDegrees: (Math.atan(p.slope) * 180) / Math.PI,
        })),
      },
    },
    include: { rows: true },
  });
  await tx.seat.createMany({
    data: l.seats.map((s) => ({
      id: v.id + "_" + s.id,
      layoutVersionId: v.id,
      auditoriumId,
      rowId: v.rows.find((r) => r.sortOrder === s.rowOrder)!.id,
      categoryId: s.category.id,
      code: s.code,
      seatNumber: s.seatNumber,
      positionXMeters: s.xMeters,
      positionYMeters: s.yMeters!,
      positionZMeters: s.zMeters,
      rotationYDegrees: 180,
      isWheelchairAccessible: s.accessibility.wheelchair,
      hasExtraLegroom: s.accessibility.extraLegroom,
    })),
  });
  return v.id;
}
export async function schedule(
  tx: Tx,
  layoutVersionId: string,
  movieId: string | null,
  startsAt: Date,
  currency: string,
  basePriceMinor: bigint,
  eventId: string | null = null,
) {
  const v = await tx.layoutVersion.findFirstOrThrow({
    where: { id: layoutVersionId, status: "PUBLISHED" },
    include: {
      layout: { include: { auditorium: true } },
      seats: { where: { isEnabled: true }, include: { category: true } },
    },
  });
  const { auditoriumId } = v;
  await tx.$queryRaw`SELECT id FROM "Auditorium" WHERE id=${auditoriumId} FOR UPDATE`;
  if (Boolean(movieId) === Boolean(eventId))
    throw Error("Choose one movie or event.");
  const movie = movieId
    ? await tx.movie.findUniqueOrThrow({ where: { id: movieId } })
    : null;
  const event = eventId
    ? await tx.event.findFirstOrThrow({
        where: { id: eventId, status: "PUBLISHED" },
      })
    : null;
  if (event && v.layout.auditorium.eventVenueId !== event.eventVenueId)
    throw Error("Choose an auditorium from the event’s venue.");
  const eventDuration =
    event?.startsAt && event.endsAt
      ? event.endsAt.getTime() - event.startsAt.getTime()
      : 120 * 60000;
  const endsAt = new Date(
    +startsAt + (movie ? (movie.runtimeMinutes ?? 120) * 60000 : eventDuration),
  );
  if (
    !(startsAt > new Date()) ||
    !v.seats.length ||
    (await tx.showtime.count({
      where: {
        auditoriumId,
        status: { not: "CANCELLED" },
        startsAt: { lt: endsAt },
        endsAt: { gt: startsAt },
      },
    }))
  )
    throw Error("Choose a future time without a scheduling conflict.");
  const show = await tx.showtime.create({
    data: {
      referenceCode: randomUUID(),
      layoutVersionId,
      auditoriumId,
      movieId,
      eventId,
      languageId: movie?.originalLanguageId ?? null,
      startsAt,
      endsAt,
      currency,
      basePriceMinor,
      format: v.layout.auditorium.format,
    },
  });
  await tx.showtimeSeat.createMany({
    data: v.seats.map((s) => ({
      showtimeId: show.id,
      seatId: s.id,
      layoutVersionId,
      auditoriumId,
      priceMinor: basePriceMinor + s.category.priceAdjustmentMinor,
    })),
  });
  return show.id;
}
