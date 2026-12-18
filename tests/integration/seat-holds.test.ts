import "dotenv/config";
import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "@/server/db/client";
import {
  acquireSeatHold,
  releaseSeatHold,
  SeatHoldError,
} from "@/server/services/seat-holds";

const suffix = Date.now() + "_" + Math.random().toString(36).slice(2, 9);
const userIds = [
  "user_concurrency_a_" + suffix,
  "user_concurrency_b_" + suffix,
];
const retryUserId = "user_concurrency_retry_" + suffix;

describe("transactional showtime seat holds", () => {
  afterAll(async () => {
    const users = await prisma.user.findMany({
      where: { clerkUserId: { in: [...userIds, retryUserId] } },
      select: { id: true },
    });
    const ids = users.map((user) => user.id);
    const holds = await prisma.seatHold.findMany({
      where: { userId: { in: ids } },
      select: { id: true },
    });
    await prisma.showtimeSeat.updateMany({
      where: { holdId: { in: holds.map((hold) => hold.id) } },
      data: { status: "AVAILABLE", holdId: null },
    });
    await prisma.seatHold.deleteMany({ where: { userId: { in: ids } } });
    await prisma.user.deleteMany({ where: { id: { in: ids } } });
    await prisma.$disconnect();
  });

  it("allows only one of two concurrent customers to hold the same showtime seat", async () => {
    const users = await Promise.all(
      userIds.map((clerkUserId, index) =>
        prisma.user.create({
          data: {
            clerkUserId,
            email: clerkUserId + "@example.test",
            name: "Concurrent customer " + (index + 1),
          },
        }),
      ),
    );
    const inventory = await prisma.showtimeSeat.findFirst({
      where: { showtime: { status: "SCHEDULED" }, status: "AVAILABLE" },
      select: { showtimeId: true, seatId: true },
    });
    expect(inventory).not.toBeNull();
    if (!inventory) return;

    const results = await Promise.allSettled(
      users.map((user) =>
        acquireSeatHold({
          showtimeId: inventory.showtimeId,
          seatIds: [inventory.seatId],
          userId: user.id,
          idempotencyKey: "concurrent_" + suffix + "_" + user.id.slice(-5),
        }),
      ),
    );
    expect(
      results.filter((result) => result.status === "fulfilled"),
    ).toHaveLength(1);
    const winner = results.find(
      (
        result,
      ): result is PromiseFulfilledResult<
        Awaited<ReturnType<typeof acquireSeatHold>>
      > => result.status === "fulfilled",
    );
    expect(winner).toBeDefined();
    const state = await prisma.showtimeSeat.findUnique({
      where: { showtimeId_seatId: inventory },
    });
    expect(state?.status).toBe("HELD");
    expect(state?.holdId).toBe(winner?.value.hold.id);
    const loser = results.find((result) => result.status === "rejected");
    if (loser?.status === "rejected") {
      expect(loser.reason).toBeInstanceOf(SeatHoldError);
    }
    if (winner)
      await releaseSeatHold(winner.value.hold.id, winner.value.hold.userId!);
  });

  it("replays the same active hold for an idempotent retry", async () => {
    const user = await prisma.user.create({
      data: {
        clerkUserId: retryUserId,
        email: retryUserId + "@example.test",
        name: "Retry customer",
      },
    });
    const seat = await prisma.showtimeSeat.findFirst({
      where: { showtime: { status: "SCHEDULED" }, status: "AVAILABLE" },
      select: { showtimeId: true, seatId: true },
    });
    expect(seat).not.toBeNull();
    if (!seat) return;
    const input = {
      showtimeId: seat.showtimeId,
      seatIds: [seat.seatId],
      userId: user.id,
      idempotencyKey: "retry_" + suffix,
    };
    const first = await acquireSeatHold(input);
    const second = await acquireSeatHold(input);
    expect(second.hold.id).toBe(first.hold.id);
    expect(second.replayed).toBe(true);
    await releaseSeatHold(first.hold.id, user.id);
  });
});
