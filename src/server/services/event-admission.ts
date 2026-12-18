import "server-only";
import { randomBytes } from "node:crypto";
import { prisma } from "@/server/db/client";
import { canCancelAtShowtime } from "@/server/services/cancellation-policy";

export async function reserveEventAdmission(
  userId: string,
  occurrenceId: string,
  quantity: number,
) {
  return prisma.$transaction(async (tx) => {
    const occurrence = await tx.eventOccurrence.findUnique({
      where: { id: occurrenceId },
      include: { event: true },
    });
    if (
      !occurrence ||
      occurrence.event.status !== "PUBLISHED" ||
      occurrence.startsAt <= new Date()
    )
      throw new Error("Event is unavailable.");
    const reserved = await tx.eventOccurrence.updateMany({
      where: {
        id: occurrenceId,
        soldCount: { lte: occurrence.capacity - quantity },
      },
      data: { soldCount: { increment: quantity } },
    });
    if (reserved.count !== 1)
      throw new Error("This event does not have enough remaining places.");
    const reference = "EV-" + randomBytes(6).toString("hex").toUpperCase();
    const order = await tx.eventTicketOrder.create({
      data: {
        reference,
        userId,
        occurrenceId,
        quantity,
        totalMinor: occurrence.priceMinor * BigInt(quantity),
        currency: occurrence.currency,
        status: "DEMO_CONFIRMED",
        tickets: {
          create: Array.from({ length: quantity }, () => ({
            ticketCode: "CV-EV-" + randomBytes(5).toString("hex").toUpperCase(),
          })),
        },
      },
    });
    await tx.notification.create({
      data: {
        userId,
        channel: "IN_APP",
        kind: "EVENT_TICKETS",
        title: "Demo event places reserved",
        body: `${quantity} demo general admission place(s) reserved. No payment was taken.`,
        payload: { reference },
      },
    });
    return order;
  });
}

export async function cancelDemoEventAdmission(
  userId: string,
  orderId: string,
) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.eventTicketOrder.findFirst({
      where: { id: orderId, userId, status: "DEMO_CONFIRMED" },
      include: { occurrence: { include: { event: true } } },
    });
    if (!order || !canCancelAtShowtime(order.occurrence.startsAt))
      throw new Error(
        "This reservation is outside the configured cancellation window.",
      );
    const changed = await tx.eventTicketOrder.updateMany({
      where: { id: orderId, userId, status: "DEMO_CONFIRMED" },
      data: { status: "DEMO_CANCELLED" },
    });
    if (changed.count !== 1)
      throw new Error("Reservation has already changed.");
    const released = await tx.eventOccurrence.updateMany({
      where: { id: order.occurrenceId, soldCount: { gte: order.quantity } },
      data: { soldCount: { decrement: order.quantity } },
    });
    if (released.count !== 1)
      throw new Error("Reservation inventory is inconsistent.");
    await tx.notification.create({
      data: {
        userId,
        kind: "EVENT_CANCELLATION",
        title: "Demo event reservation cancelled",
        body: `Reservation ${order.reference} was cancelled. No refund was needed because no payment was taken.`,
      },
    });
    return order;
  });
}
