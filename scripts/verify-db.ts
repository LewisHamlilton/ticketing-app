import "dotenv/config";
import assert from "node:assert/strict";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is required to verify the database.");
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

const seededAuditoriumIds = [
  "auditorium-marina-a",
  "auditorium-marina-b",
  "auditorium-mumbai-a",
  "auditorium-bengaluru-a",
  "auditorium-riverfront-a",
];

async function main() {
  const [
    cities,
    movies,
    demoMovies,
    cinemas,
    auditoriums,
    layouts,
    seats,
    showtimes,
    inventory,
  ] = await Promise.all([
    prisma.city.count(),
    prisma.movie.count(),
    prisma.movie.count({ where: { metadataSource: "seed-demo" } }),
    prisma.cinema.count(),
    prisma.auditorium.count({ where: { id: { in: seededAuditoriumIds } } }),
    prisma.layoutVersion.count({
      where: { status: "PUBLISHED", auditoriumId: { in: seededAuditoriumIds } },
    }),
    prisma.seat.count({
      where: { isEnabled: true, auditoriumId: { in: seededAuditoriumIds } },
    }),
    prisma.showtime.count({
      where: { status: "SCHEDULED", referenceCode: { startsWith: "DEMO-" } },
    }),
    prisma.showtimeSeat.count({
      where: { showtime: { referenceCode: { startsWith: "DEMO-" } } },
    }),
  ]);

  assert.equal(cities, 3, "expected three seeded cities");
  assert.equal(demoMovies, 3, "expected three seeded demo movies");
  assert.equal(cinemas, 3, "expected three seeded cinemas");
  assert.equal(auditoriums, 5, "expected four cinema halls and one event hall");
  assert.equal(
    layouts,
    5,
    "expected one published layout version per auditorium",
  );
  assert.equal(seats, 276, "expected the deterministic seat layouts");
  assert.equal(showtimes, 7, "expected seven seeded showtimes");
  assert.equal(
    inventory,
    398,
    "expected one availability row per showtime seat",
  );

  const showtimeLayouts = await prisma.showtime.findMany({
    select: {
      referenceCode: true,
      layoutVersionId: true,
      layoutVersion: {
        select: { seats: { where: { isEnabled: true }, select: { id: true } } },
      },
      seats: {
        select: {
          seat: { select: { layoutVersionId: true } },
        },
      },
    },
  });

  for (const showtime of showtimeLayouts) {
    assert.equal(
      showtime.seats.length,
      showtime.layoutVersion.seats.length,
      `${showtime.referenceCode} should have inventory for every enabled seat in its layout`,
    );
    assert.ok(
      showtime.seats.every(
        (inventorySeat) =>
          inventorySeat.seat.layoutVersionId === showtime.layoutVersionId,
      ),
      `${showtime.referenceCode} inventory must use the referenced layout version`,
    );
  }

  console.log(
    `Database verified: ${cities} cities, ${demoMovies} seeded demo movies (${movies} total movies), ${cinemas} cinemas, ${auditoriums} auditoriums, ${seats} seats, ${showtimes} showtimes, ${inventory} showtime-seat rows.`,
  );
}

main()
  .catch((error: unknown) => {
    console.error("Database verification failed.", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
