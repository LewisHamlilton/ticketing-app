import { randomBytes } from "node:crypto";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/server/db/client";
import {
  cacheSeatHold,
  clearSeatHoldCache,
} from "@/server/services/realtime-events";

const MAX_TTL_SECONDS = 5 * 60;
function ttlSeconds() {
  const configured = Number(
    process.env.SEAT_HOLD_TTL_SECONDS ?? MAX_TTL_SECONDS,
  );
  return Math.max(
    60,
    Math.min(
      MAX_TTL_SECONDS,
      Number.isSafeInteger(configured) ? configured : MAX_TTL_SECONDS,
    ),
  );
}

export class SeatHoldError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly unavailableSeatIds: string[] = [],
  ) {
    super(message);
    this.name = "SeatHoldError";
  }
}

async function lockSeats(
  tx: Prisma.TransactionClient,
  showtimeId: string,
  seatIds: string[],
) {
  for (const seatId of [...seatIds].sort()) {
    const rows = await tx.$queryRaw<
      Array<{ seatId: string }>
    >`SELECT "seatId" FROM "ShowtimeSeat" WHERE "showtimeId" = ${showtimeId} AND "seatId" = ${seatId} FOR UPDATE`;
    if (!rows.length)
      throw new SeatHoldError(
        "One or more seats do not belong to this showtime.",
        409,
        [seatId],
      );
  }
}

async function cancelPendingBooking(
  tx: Prisma.TransactionClient,
  booking: { id: string; couponId: string | null },
  status: "CANCELLED" | "EXPIRED",
) {
  await tx.bookingItem.deleteMany({ where: { bookingId: booking.id } });
  await tx.foodOrder.updateMany({
    where: { bookingId: booking.id, status: "AWAITING_PAYMENT" },
    data: { status: "CANCELLED" },
  });
  if (booking.couponId) {
    await tx.coupon.updateMany({
      where: { id: booking.couponId, redeemedCount: { gt: 0 } },
      data: { redeemedCount: { decrement: 1 } },
    });
  }
  await tx.booking.update({
    where: { id: booking.id },
    data: { status },
  });
}

export async function acquireSeatHold(input: {
  showtimeId: string;
  seatIds: string[];
  userId: string;
  idempotencyKey: string;
}) {
  const ids = [...new Set(input.seatIds)].sort();
  if (!ids.length || ids.length > 10 || ids.length !== input.seatIds.length)
    throw new SeatHoldError("Select 1 to 10 unique seats.", 400);
  if (!/^[a-zA-Z0-9._:-]{8,96}$/.test(input.idempotencyKey))
    throw new SeatHoldError("A valid idempotency key is required.", 400);
  const idempotencyKey = `${input.userId}:${input.idempotencyKey}`.slice(
    0,
    128,
  );
  const prior = await prisma.seatHold.findUnique({
    where: { idempotencyKey },
    include: { seats: { select: { seatId: true } } },
  });
  if (prior) {
    if (prior.userId !== input.userId || prior.showtimeId !== input.showtimeId)
      throw new SeatHoldError("That request key is already in use.", 409);
    if (prior.status === "ACTIVE" && prior.expiresAt > new Date())
      return {
        hold: prior,
        seatIds: prior.seats.map((seat) => seat.seatId),
        replayed: true,
        realtime: true,
      };
    throw new SeatHoldError(
      "That checkout hold has expired. Select seats again.",
      409,
    );
  }

  const runTransaction = () =>
    prisma.$transaction(
      async (tx) => {
        await lockSeats(tx, input.showtimeId, ids);
        const now = new Date();
        const expired = await tx.seatHold.findMany({
          where: {
            showtimeId: input.showtimeId,
            status: "ACTIVE",
            expiresAt: { lte: now },
            seats: { some: { seatId: { in: ids } } },
          },
          select: {
            id: true,
            booking: { select: { id: true, status: true, couponId: true } },
          },
        });
        if (expired.length) {
          const expiredIds = expired.map((hold) => hold.id);
          for (const hold of expired) {
            if (hold.booking?.status === "PENDING_PAYMENT")
              await cancelPendingBooking(tx, hold.booking, "EXPIRED");
          }
          await tx.seatHold.updateMany({
            where: { id: { in: expiredIds }, status: "ACTIVE" },
            data: { status: "EXPIRED", releasedAt: now },
          });
          await tx.showtimeSeat.updateMany({
            where: {
              showtimeId: input.showtimeId,
              holdId: { in: expiredIds },
              status: "HELD",
            },
            data: { status: "AVAILABLE", holdId: null },
          });
        }
        const inventory = await tx.showtimeSeat.findMany({
          where: { showtimeId: input.showtimeId, seatId: { in: ids } },
          select: { seatId: true, status: true, holdId: true },
        });
        const unavailable = inventory
          .filter((seat) => seat.status !== "AVAILABLE")
          .map((seat) => seat.seatId);
        if (unavailable.length)
          throw new SeatHoldError(
            "Some seats were just taken. Refresh availability and choose again.",
            409,
            unavailable,
          );
        const expiresAt = new Date(Date.now() + ttlSeconds() * 1000);
        const hold = await tx.seatHold.create({
          data: {
            showtimeId: input.showtimeId,
            userId: input.userId,
            idempotencyKey,
            status: "ACTIVE",
            expiresAt,
          },
        });
        const result = await tx.showtimeSeat.updateMany({
          where: {
            showtimeId: input.showtimeId,
            seatId: { in: ids },
            status: "AVAILABLE",
          },
          data: { status: "HELD", holdId: hold.id },
        });
        if (result.count !== ids.length)
          throw new SeatHoldError(
            "Seat availability changed. Refresh and try again.",
            409,
          );
        return { ...hold, seats: ids.map((seatId) => ({ seatId })) };
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        maxWait: 5000,
        timeout: 10000,
      },
    );
  let created: Awaited<ReturnType<typeof runTransaction>>;
  try {
    created = await runTransaction();
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      (error.code === "P2034" ||
        (error.code === "P2010" && error.message.includes("40001")))
    ) {
      const current = await prisma.showtimeSeat.findMany({
        where: { showtimeId: input.showtimeId, seatId: { in: ids } },
        select: { seatId: true, status: true },
      });
      const unavailable = current
        .filter((seat) => seat.status !== "AVAILABLE")
        .map((seat) => seat.seatId);
      if (unavailable.length) {
        throw new SeatHoldError(
          "Some seats were just taken. Refresh availability and choose again.",
          409,
          unavailable,
        );
      }
      throw new SeatHoldError(
        "Availability changed while reserving seats. Please retry.",
        409,
      );
    }
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      const replay = await prisma.seatHold.findUnique({
        where: { idempotencyKey },
        include: { seats: { select: { seatId: true } } },
      });
      if (
        replay?.userId === input.userId &&
        replay.showtimeId === input.showtimeId &&
        replay.status === "ACTIVE" &&
        replay.expiresAt > new Date()
      ) {
        return {
          hold: replay,
          seatIds: replay.seats.map((seat) => seat.seatId),
          replayed: true,
          realtime: true,
        };
      }
      throw new SeatHoldError("That request key is already in use.", 409);
    }
    throw error;
  }
  let realtime = true;
  try {
    await cacheSeatHold(input.showtimeId, created.id, ids, created.expiresAt);
  } catch {
    realtime = false;
  }
  return { hold: created, seatIds: ids, replayed: false, realtime };
}

export async function releaseSeatHold(holdId: string, userId: string) {
  const result = await prisma.$transaction(
    async (tx) => {
      const hold = await tx.seatHold.findUnique({
        where: { id: holdId },
        include: {
          seats: { select: { seatId: true } },
          booking: { select: { id: true, status: true, couponId: true } },
        },
      });
      if (!hold || hold.userId !== userId)
        throw new SeatHoldError("Hold was not found.", 404);
      if (hold.booking?.status === "CONFIRMED")
        throw new SeatHoldError(
          "A confirmed booking cannot be released as a hold.",
          409,
        );
      const ids = hold.seats.map((seat) => seat.seatId).sort();
      await lockSeats(tx, hold.showtimeId, ids);
      if (hold.status !== "ACTIVE")
        return { showtimeId: hold.showtimeId, seatIds: ids, released: false };
      const now = new Date();
      const expired = hold.expiresAt <= now;
      if (hold.booking?.status === "PENDING_PAYMENT")
        await cancelPendingBooking(
          tx,
          hold.booking,
          expired ? "EXPIRED" : "CANCELLED",
        );
      await tx.seatHold.update({
        where: { id: hold.id },
        data: { status: expired ? "EXPIRED" : "RELEASED", releasedAt: now },
      });
      await tx.showtimeSeat.updateMany({
        where: { showtimeId: hold.showtimeId, holdId: hold.id, status: "HELD" },
        data: { status: "AVAILABLE", holdId: null },
      });
      return { showtimeId: hold.showtimeId, seatIds: ids, released: true };
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  );
  let realtime = true;
  try {
    await clearSeatHoldCache(result.showtimeId, result.seatIds);
  } catch {
    realtime = false;
  }
  return { ...result, realtime };
}

export async function currentSeatHold(showtimeId: string, userId: string) {
  const now = new Date();
  return prisma.seatHold.findFirst({
    where: { showtimeId, userId, status: "ACTIVE", expiresAt: { gt: now } },
    include: { seats: { select: { seatId: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function confirmHeldBooking(
  holdId: string,
  userId: string,
  idempotencyKey: string,
) {
  if (!/^[a-zA-Z0-9._:-]{8,128}$/.test(idempotencyKey))
    throw new SeatHoldError("A valid idempotency key is required.", 400);
  const existing = await prisma.booking.findFirst({
    where: { seatHoldId: holdId, userId },
    include: { items: true },
  });
  if (existing) return { booking: existing, replayed: true };
  try {
    const booking = await prisma.$transaction(
      async (tx) => {
        const hold = await tx.seatHold.findUnique({
          where: { id: holdId },
          include: {
            seats: { include: { seat: { include: { category: true } } } },
          },
        });
        if (!hold || hold.userId !== userId)
          throw new SeatHoldError("Hold was not found.", 404);
        const now = new Date();
        if (hold.status !== "ACTIVE" || hold.expiresAt <= now)
          throw new SeatHoldError(
            "Checkout hold expired. Select seats again.",
            409,
          );
        const seats = [...hold.seats].sort((a, b) =>
          a.seatId.localeCompare(b.seatId),
        );
        await lockSeats(
          tx,
          hold.showtimeId,
          seats.map((seat) => seat.seatId),
        );
        const valid = await tx.showtimeSeat.findMany({
          where: {
            showtimeId: hold.showtimeId,
            holdId: hold.id,
            status: "HELD",
            seatId: { in: seats.map((seat) => seat.seatId) },
          },
          select: { seatId: true, priceMinor: true },
        });
        if (valid.length !== seats.length)
          throw new SeatHoldError(
            "Some held seats are no longer available.",
            409,
          );
        const subtotalMinor = valid.reduce(
          (sum, seat) => sum + seat.priceMinor,
          0n,
        );
        const showtime = await tx.showtime.findUniqueOrThrow({
          where: { id: hold.showtimeId },
          select: { currency: true },
        });
        const created = await tx.booking.create({
          data: {
            bookingReference: `CV${randomBytes(6).toString("hex").toUpperCase()}`,
            userId,
            showtimeId: hold.showtimeId,
            seatHoldId: hold.id,
            status: "PENDING_PAYMENT",
            paymentExpiresAt: hold.expiresAt,
            subtotalMinor,
            totalMinor: subtotalMinor,
            currency: showtime.currency,
            items: {
              create: seats.map((item) => {
                const seat = valid.find(
                  (entry) => entry.seatId === item.seatId,
                )!;
                return {
                  showtimeSeat: {
                    connect: {
                      showtimeId_seatId: {
                        showtimeId: hold.showtimeId,
                        seatId: item.seatId,
                      },
                    },
                  },
                  seatCodeSnapshot: item.seat.code,
                  categoryNameSnapshot: item.seat.category.name,
                  unitPriceMinor: seat.priceMinor,
                  currency: showtime.currency,
                };
              }),
            },
          },
          include: { items: true },
        });
        await tx.auditLog.create({
          data: {
            userId,
            action: "BOOKING_PENDING_PAYMENT",
            entityType: "Booking",
            entityId: created.id,
            metadata: { holdId: hold.id, idempotencyKey },
          },
        });
        return created;
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        maxWait: 5000,
        timeout: 10000,
      },
    );
    return { booking, replayed: false };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      const replay = await prisma.booking.findFirst({
        where: { seatHoldId: holdId, userId },
        include: { items: true },
      });
      if (replay) return { booking: replay, replayed: true };
    }
    throw error;
  }
}

export async function expireSeatHold(holdId: string) {
  const changed = await prisma.$transaction(
    async (tx) => {
      const hold = await tx.seatHold.findUnique({
        where: { id: holdId },
        include: { seats: { select: { seatId: true } }, booking: true },
      });
      if (!hold || hold.status !== "ACTIVE") return null;
      const now = new Date();
      const bookingExpired =
        hold.booking?.status === "PENDING_PAYMENT" &&
        hold.booking.paymentExpiresAt !== null &&
        hold.booking.paymentExpiresAt <= now;
      if (hold.expiresAt > now && !bookingExpired) return null;
      await lockSeats(
        tx,
        hold.showtimeId,
        hold.seats.map((seat) => seat.seatId),
      );
      if (hold.booking?.status === "PENDING_PAYMENT" && !bookingExpired)
        return null;
      if (bookingExpired && hold.booking) {
        await cancelPendingBooking(tx, hold.booking, "EXPIRED");
      }
      await tx.seatHold.update({
        where: { id: hold.id },
        data: { status: "EXPIRED", releasedAt: now },
      });
      await tx.showtimeSeat.updateMany({
        where: { showtimeId: hold.showtimeId, holdId: hold.id, status: "HELD" },
        data: { status: "AVAILABLE", holdId: null },
      });
      return {
        showtimeId: hold.showtimeId,
        seatIds: hold.seats.map((seat) => seat.seatId),
      };
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  );
  if (!changed) return false;
  try {
    await clearSeatHoldCache(changed.showtimeId, changed.seatIds);
  } catch {
    /* PostgreSQL remains authoritative; clients reconcile on reconnect. */
  }
  return true;
}

export async function expireDueSeatHolds() {
  const now = new Date();
  const due = await prisma.seatHold.findMany({
    where: {
      status: "ACTIVE",
      OR: [
        { expiresAt: { lte: now } },
        {
          booking: {
            is: { status: "PENDING_PAYMENT", paymentExpiresAt: { lte: now } },
          },
        },
      ],
    },
    select: { id: true },
    take: 100,
  });
  for (const hold of due) await expireSeatHold(hold.id).catch(() => false);
}
