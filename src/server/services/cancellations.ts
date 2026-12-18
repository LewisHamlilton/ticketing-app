import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/server/db/client";
import { processRazorpayRefund } from "@/server/services/payments";
import { clearSeatHoldCache } from "@/server/services/realtime-events";
import {
  canCancelAtShowtime,
  cancellationCutoffMinutes,
} from "@/server/services/cancellation-policy";

export class CancellationError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
    this.name = "CancellationError";
  }
}

export { canCancelAtShowtime } from "@/server/services/cancellation-policy";

export async function cancelBooking(
  userId: string,
  bookingId: string,
  actorId = userId,
) {
  const cutoff = cancellationCutoffMinutes();
  if (cutoff === null)
    throw new CancellationError("Cancellation policy is not configured.", 503);
  const result = await prisma.$transaction(
    async (tx) => {
      const booking = await tx.booking.findFirst({
        where: { id: bookingId, userId },
        include: {
          showtime: { select: { startsAt: true } },
          items: true,
          payments: {
            where: { status: "CAPTURED" },
            orderBy: { capturedAt: "desc" },
          },
        },
      });
      if (!booking) throw new CancellationError("Booking was not found.", 404);
      if (booking.status === "CANCELLED" || booking.status === "REFUNDED") {
        const refund = await tx.refund.findFirst({
          where: {
            payment: { bookingId: booking.id },
            idempotencyKey: { startsWith: "booking-cancel-" },
          },
          select: { id: true, status: true },
        });
        return {
          bookingId,
          alreadyCancelled: true,
          refundId: refund?.id ?? null,
          refundStatus: refund?.status ?? null,
          showtimeId: booking.showtimeId,
          seatIds: [] as string[],
        };
      }
      if (booking.status !== "CONFIRMED")
        throw new CancellationError(
          "Only confirmed bookings can be cancelled.",
          409,
        );
      if (!canCancelAtShowtime(booking.showtime.startsAt))
        throw new CancellationError(
          `Cancellation is available until ${cutoff} minutes before the showtime.`,
          409,
        );
      const payment = booking.payments[0];
      if (!payment)
        throw new CancellationError(
          "A captured payment record is required to cancel this booking.",
          409,
        );
      const seatIds = booking.items.map((item) => item.seatId).sort();
      for (const seatId of seatIds) {
        await tx.$queryRaw`SELECT "seatId" FROM "ShowtimeSeat" WHERE "showtimeId" = ${booking.showtimeId} AND "seatId" = ${seatId} FOR UPDATE`;
      }
      await tx.showtimeSeat.updateMany({
        where: {
          showtimeId: booking.showtimeId,
          seatId: { in: seatIds },
          status: "BOOKED",
        },
        data: { status: "AVAILABLE" },
      });
      await tx.bookingItem.updateMany({
        where: { bookingId, isActive: true },
        data: { isActive: false },
      });
      await tx.ticket.updateMany({
        where: { bookingItem: { bookingId }, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      await tx.foodOrder.updateMany({
        where: { bookingId, status: "PLACED" },
        data: { status: "CANCELLED" },
      });
      await tx.booking.update({
        where: { id: bookingId },
        data: { status: "CANCELLED", cancelledAt: new Date() },
      });
      const key = "booking-cancel-" + payment.id;
      const refund = await tx.refund.upsert({
        where: { idempotencyKey: key },
        create: {
          paymentId: payment.id,
          amountMinor: payment.amountMinor,
          currency: payment.currency,
          status: payment.provider === "DEMO" ? "PROCESSED" : "PENDING",
          reason:
            "Customer cancellation within the published cancellation window.",
          idempotencyKey: key,
          ...(payment.provider === "DEMO" ? { processedAt: new Date() } : {}),
        },
        update: {},
        select: { id: true, status: true },
      });
      if (payment.provider === "DEMO")
        await tx.payment.update({
          where: { id: payment.id },
          data: { status: "REFUNDED" },
        });
      await tx.auditLog.create({
        data: {
          userId: actorId,
          action: "BOOKING_CANCELLED",
          entityType: "Booking",
          entityId: bookingId,
          metadata: { refundId: refund.id },
        },
      });
      return {
        bookingId,
        alreadyCancelled: false,
        refundId: refund.id,
        refundStatus: refund.status,
        showtimeId: booking.showtimeId,
        seatIds,
      };
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      maxWait: 5000,
      timeout: 15000,
    },
  );
  if (!result.alreadyCancelled && result.showtimeId && result.seatIds.length) {
    try {
      await clearSeatHoldCache(result.showtimeId, result.seatIds);
    } catch {
      /* PostgreSQL is authoritative; clients reconcile on refresh. */
    }
  }
  if (result.refundId && result.refundStatus === "PENDING") {
    try {
      await processRazorpayRefund(result.refundId);
    } catch {
      // Cancellation is committed; the refund remains visible and retryable.
    }
  }
  const refund = result.refundId
    ? await prisma.refund.findUnique({
        where: { id: result.refundId },
        select: { id: true, status: true, amountMinor: true, currency: true },
      })
    : null;
  return {
    bookingId,
    alreadyCancelled: result.alreadyCancelled,
    refund: refund
      ? { ...refund, amountMinor: refund.amountMinor.toString() }
      : null,
  };
}
