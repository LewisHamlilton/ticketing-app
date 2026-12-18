import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/server/db/client";
import {
  createTicketQrToken,
  hashTicketQrToken,
  verifyTicketQrToken,
} from "@/server/services/ticket-qr";

export class TicketAccessError extends Error {
  constructor(
    message: string,
    readonly status = 404,
  ) {
    super(message);
    this.name = "TicketAccessError";
  }
}

export class TicketValidationError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
    this.name = "TicketValidationError";
  }
}

const ticketInclude = {
  bookingItem: {
    include: {
      booking: {
        include: {
          user: { select: { id: true, email: true, name: true } },
          payments: {
            where: {
              status: { in: ["CAPTURED", "PARTIALLY_REFUNDED", "REFUNDED"] },
            },
            include: { refunds: true },
          },
          foodOrders: { include: { items: true } },
          items: { select: { id: true, seatCodeSnapshot: true } },
          showtime: {
            include: {
              movie: { select: { title: true, posterPath: true, slug: true } },
              event: { select: { title: true } },
              auditorium: {
                include: {
                  cinema: { include: { city: true } },
                  eventVenue: { include: { city: true } },
                },
              },
            },
          },
        },
      },
    },
  },
  admittedBy: { select: { id: true, name: true } },
} satisfies Prisma.TicketInclude;

export async function getTicketForOwner(userId: string, ticketId: string) {
  const row = await prisma.ticket.findFirst({
    where: {
      id: ticketId,
      bookingItem: { booking: { userId } },
    },
    include: ticketInclude,
  });
  if (!row) return null;
  let qrToken: string | null = null;
  if (!row.revokedAt && row.bookingItem.booking.status === "CONFIRMED") {
    qrToken = createTicketQrToken(row.id);
    const expectedHash = hashTicketQrToken(qrToken);
    if (row.qrTokenHash !== expectedHash) {
      await prisma.ticket.updateMany({
        where: { id: row.id, qrTokenHash: row.qrTokenHash, revokedAt: null },
        data: { qrTokenHash: expectedHash },
      });
    }
  }
  return { ...row, qrToken };
}

export async function getTicketPdfData(userId: string, ticketId: string) {
  const ticket = await getTicketForOwner(userId, ticketId);
  if (!ticket || !ticket.qrToken || ticket.revokedAt)
    throw new TicketAccessError("This ticket is not available for download.");
  const booking = ticket.bookingItem.booking;
  const showtime = booking.showtime;
  const cinema = showtime.auditorium.cinema;
  const venue = showtime.auditorium.eventVenue;
  const payment = booking.payments[0];
  return {
    ticketId: ticket.id,
    ticketCode: ticket.ticketCode,
    bookingId: booking.id,
    bookingReference: booking.bookingReference,
    qrToken: ticket.qrToken,
    movieTitle:
      showtime.movie?.title ?? showtime.event?.title ?? "Cinema event",
    posterPath: showtime.movie?.posterPath ?? null,
    cinemaName: cinema?.name ?? venue?.name ?? "Event venue",
    auditoriumName: showtime.auditorium.name,
    dateTime: showtime.startsAt,
    timezone: cinema?.timezone ?? venue?.timezone ?? "UTC",
    projectionFormat: showtime.customFormatLabel ?? showtime.format,
    seats: booking.items.map((item) => item.seatCodeSnapshot),
    foodItems: booking.foodOrders.flatMap((order) =>
      order.items.map((item) => ({
        name: item.nameSnapshot,
        quantity: item.quantity,
      })),
    ),
    amountPaidMinor: (payment?.amountMinor ?? 0n).toString(),
    currency: booking.currency,
    paymentStatus: payment?.status ?? "UNKNOWN",
    refunds:
      payment?.refunds.map((refund) => ({
        status: refund.status,
        amountMinor: refund.amountMinor.toString(),
        currency: refund.currency,
      })) ?? [],
    bookingStatus: booking.status,
    admittedAt: ticket.admittedAt,
    revokedAt: ticket.revokedAt,
  };
}

export async function validateTicketForAdmission(
  qrToken: string,
  adminUserId: string,
) {
  const parsed = verifyTicketQrToken(qrToken);
  if (!parsed)
    throw new TicketValidationError("QR code is invalid or unreadable.", 400);
  return prisma.$transaction(
    async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "Ticket" WHERE "id" = ${parsed.ticketId} FOR UPDATE`;
      const ticket = await tx.ticket.findUnique({
        where: { id: parsed.ticketId },
        include: {
          bookingItem: {
            include: {
              booking: {
                include: {
                  showtime: {
                    include: {
                      movie: { select: { title: true } },
                      event: { select: { title: true } },
                      auditorium: {
                        include: {
                          cinema: { select: { name: true } },
                          eventVenue: { select: { name: true } },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      });
      if (!ticket || ticket.qrTokenHash !== parsed.tokenHash)
        throw new TicketValidationError("QR code is invalid.", 404);
      if (ticket.revokedAt || ticket.bookingItem.booking.status !== "CONFIRMED")
        throw new TicketValidationError("This ticket has been cancelled.", 409);
      if (ticket.admittedAt)
        throw new TicketValidationError(
          "This ticket has already been used.",
          409,
        );
      const now = new Date();
      const used = await tx.ticket.updateMany({
        where: {
          id: ticket.id,
          qrTokenHash: parsed.tokenHash,
          admittedAt: null,
          revokedAt: null,
        },
        data: { admittedAt: now, admittedByUserId: adminUserId },
      });
      if (used.count !== 1)
        throw new TicketValidationError(
          "This ticket has already been used.",
          409,
        );
      await tx.auditLog.create({
        data: {
          userId: adminUserId,
          action: "TICKET_ADMITTED",
          entityType: "Ticket",
          entityId: ticket.id,
          metadata: { ticketCode: ticket.ticketCode },
        },
      });
      return {
        status: "VALIDATED" as const,
        ticketCode: ticket.ticketCode,
        movieTitle:
          ticket.bookingItem.booking.showtime.movie?.title ??
          ticket.bookingItem.booking.showtime.event?.title ??
          "Cinema event",
        cinemaName:
          ticket.bookingItem.booking.showtime.auditorium.cinema?.name ??
          ticket.bookingItem.booking.showtime.auditorium.eventVenue?.name ??
          "Venue",
        showtime: ticket.bookingItem.booking.showtime.startsAt.toISOString(),
        seat: ticket.bookingItem.seatCodeSnapshot,
        admittedAt: now.toISOString(),
      };
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      maxWait: 5000,
      timeout: 10000,
    },
  );
}
