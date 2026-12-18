import "dotenv/config";
import { afterAll, expect, it } from "vitest";
import { prisma } from "@/server/db/client";
import {
  cancelDemoEventAdmission,
  reserveEventAdmission,
} from "@/server/services/event-admission";

const suffix = crypto.randomUUID();
const clerkUserId = `event_test_${suffix}`;
let userId = "";
let occurrenceId = "";
const orderIds: string[] = [];

afterAll(async () => {
  if (orderIds.length)
    await prisma.eventTicketOrder.deleteMany({
      where: { id: { in: orderIds } },
    });
  if (occurrenceId)
    await prisma.eventOccurrence.deleteMany({ where: { id: occurrenceId } });
  if (userId) {
    await prisma.notification.deleteMany({ where: { userId } });
    await prisma.user.deleteMany({ where: { id: userId } });
  }
  await prisma.$disconnect();
});

it("reserves general-admission inventory atomically and issues demo tickets", async () => {
  const event = await prisma.event.findFirstOrThrow({
    where: { status: "PUBLISHED" },
    select: { id: true, eventVenueId: true },
  });
  const user = await prisma.user.create({
    data: {
      clerkUserId,
      email: `${clerkUserId}@example.test`,
      role: "CUSTOMER",
    },
  });
  userId = user.id;
  occurrenceId = `test_occ_${suffix}`;
  await prisma.eventOccurrence.create({
    data: {
      id: occurrenceId,
      eventId: event.id,
      eventVenueId: event.eventVenueId,
      startsAt: new Date(Date.now() + 86400000),
      endsAt: new Date(Date.now() + 90000000),
      capacity: 1,
      priceMinor: 2500n,
      currency: "SGD",
    },
  });
  const results = await Promise.allSettled([
    reserveEventAdmission(user.id, occurrenceId, 1),
    reserveEventAdmission(user.id, occurrenceId, 1),
  ]);
  const successes = results.filter(
    (
      r,
    ): r is PromiseFulfilledResult<
      Awaited<ReturnType<typeof reserveEventAdmission>>
    > => r.status === "fulfilled",
  );
  const failures = results.filter((r) => r.status === "rejected");
  expect(successes).toHaveLength(1);
  expect(failures).toHaveLength(1);
  const order = successes[0].value;
  orderIds.push(order.id);
  expect(order.totalMinor).toBe(2500n);
  expect(order.status).toBe("DEMO_CONFIRMED");
  const stored = await prisma.eventTicketOrder.findUniqueOrThrow({
    where: { id: order.id },
    include: { tickets: true },
  });
  expect(stored.tickets).toHaveLength(1);
  expect(stored.tickets[0].ticketCode).toMatch(/^CV-EV-/);
  expect(
    await prisma.eventOccurrence
      .findUniqueOrThrow({ where: { id: occurrenceId } })
      .then((o) => o.soldCount),
  ).toBe(1);
  expect(
    await prisma.notification.count({
      where: { userId, kind: "EVENT_TICKETS" },
    }),
  ).toBe(1);
  const oldCutoff = process.env.BOOKING_CANCEL_CUTOFF_MINUTES;
  process.env.BOOKING_CANCEL_CUTOFF_MINUTES = "0";
  try {
    await cancelDemoEventAdmission(user.id, order.id);
    expect(
      await prisma.eventOccurrence
        .findUniqueOrThrow({ where: { id: occurrenceId } })
        .then((item) => item.soldCount),
    ).toBe(0);
    expect(
      await prisma.eventTicketOrder
        .findUniqueOrThrow({ where: { id: order.id } })
        .then((item) => item.status),
    ).toBe("DEMO_CANCELLED");
    await expect(cancelDemoEventAdmission(user.id, order.id)).rejects.toThrow(
      "cancellation window",
    );
  } finally {
    if (oldCutoff === undefined)
      delete process.env.BOOKING_CANCEL_CUTOFF_MINUTES;
    else process.env.BOOKING_CANCEL_CUTOFF_MINUTES = oldCutoff;
  }
});
