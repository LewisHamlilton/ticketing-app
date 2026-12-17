import "dotenv/config";
import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "../../src/server/db/client";

describe("PostgreSQL database architecture", () => {
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("stores showtime-specific seats against the exact auditorium layout version", async () => {
    const showtimes = await prisma.showtime.findMany({
      select: {
        layoutVersionId: true,
        layoutVersion: {
          select: {
            seats: { where: { isEnabled: true }, select: { id: true } },
          },
        },
        seats: {
          select: {
            seat: { select: { layoutVersionId: true } },
          },
        },
      },
    });

    expect(showtimes.length).toBeGreaterThan(0);
    for (const showtime of showtimes) {
      expect(showtime.seats).toHaveLength(showtime.layoutVersion.seats.length);
      expect(
        showtime.seats.every(
          (item) => item.seat.layoutVersionId === showtime.layoutVersionId,
        ),
      ).toBe(true);
    }
  });

  it("rejects duplicate inventory rows for a showtime and seat", async () => {
    const inventorySeat = await prisma.showtimeSeat.findFirst({
      select: {
        showtimeId: true,
        seatId: true,
        layoutVersionId: true,
        auditoriumId: true,
        status: true,
        priceMinor: true,
      },
    });
    expect(inventorySeat).not.toBeNull();
    if (!inventorySeat) return;

    await expect(
      prisma.showtimeSeat.create({ data: inventorySeat }),
    ).rejects.toMatchObject({
      code: "P2002",
    });
  });

  it("rejects inventory that mixes seats from another auditorium layout version", async () => {
    const showtime = await prisma.showtime.findFirst({
      select: { id: true, layoutVersionId: true, auditoriumId: true },
    });
    expect(showtime).not.toBeNull();
    if (!showtime) return;

    const seatFromDifferentLayout = await prisma.seat.findFirst({
      where: { layoutVersionId: { not: showtime.layoutVersionId } },
      select: { id: true },
    });
    expect(seatFromDifferentLayout).not.toBeNull();
    if (!seatFromDifferentLayout) return;

    await expect(
      prisma.showtimeSeat.create({
        data: {
          showtimeId: showtime.id,
          seatId: seatFromDifferentLayout.id,
          layoutVersionId: showtime.layoutVersionId,
          auditoriumId: showtime.auditoriumId,
          status: "AVAILABLE",
          priceMinor: 1000n,
        },
      }),
    ).rejects.toMatchObject({ code: "P2003" });
  });

  it("rejects negative inventory prices at the database boundary", async () => {
    const inventorySeat = await prisma.showtimeSeat.findFirst({
      select: { showtimeId: true, seatId: true },
    });
    expect(inventorySeat).not.toBeNull();
    if (!inventorySeat) return;

    await expect(
      prisma.showtimeSeat.update({
        where: { showtimeId_seatId: inventorySeat },
        data: { priceMinor: -1n },
      }),
    ).rejects.toMatchObject({
      code: "P2039",
      meta: {
        driverAdapterError: {
          cause: { code: "23514" },
        },
      },
    });
  });

  it("persists integer minor units for seat prices", async () => {
    const seat = await prisma.showtimeSeat.findFirst({
      select: { priceMinor: true },
    });
    expect(typeof seat?.priceMinor).toBe("bigint");
    expect(seat?.priceMinor).toBeGreaterThan(0n);
  });
});
