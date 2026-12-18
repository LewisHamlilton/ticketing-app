import type { AuditoriumFormat } from "@/generated/prisma/client";
import { prisma } from "@/server/db/client";

const bookingDashboardInclude = {
  items: { include: { ticket: true } },
  payments: {
    orderBy: { createdAt: "desc" as const },
    include: { refunds: true },
  },
  foodOrders: { include: { items: true } },
  showtime: {
    include: {
      movie: { select: { title: true, posterPath: true, slug: true } },
      event: { select: { title: true } },
      auditorium: {
        include: {
          cinema: { include: { city: { select: { name: true } } } },
          eventVenue: { include: { city: { select: { name: true } } } },
        },
      },
    },
  },
};

export async function getUserBookingHistory(userId: string) {
  const rows = await prisma.booking.findMany({
    where: { userId },
    orderBy: [{ showtime: { startsAt: "desc" } }, { createdAt: "desc" }],
    include: bookingDashboardInclude,
  });
  const now = new Date();
  return {
    upcoming: rows.filter(
      (row) => row.status === "CONFIRMED" && row.showtime.startsAt >= now,
    ),
    previous: rows.filter(
      (row) => row.status !== "CONFIRMED" || row.showtime.startsAt < now,
    ),
  };
}

export async function getBookingEmailStatus(bookingId: string) {
  const row = await prisma.notification.findUnique({
    where: { dedupeKey: "booking-confirmed:" + bookingId },
    select: { emailStatus: true, sentAt: true },
  });
  return row?.sentAt ? "SENT" : (row?.emailStatus ?? "PENDING");
}

export async function getBookingForOwner(userId: string, bookingId: string) {
  return prisma.booking.findFirst({
    where: { id: bookingId, userId },
    include: {
      ...bookingDashboardInclude,
      items: {
        orderBy: { seatCodeSnapshot: "asc" },
        include: { ticket: true },
      },
    },
  });
}

export async function saveUserPreferences(input: {
  userId: string;
  preferredCityId: string | null;
  preferredFormats: AuditoriumFormat[];
  genreIds: string[];
  emailUpdates: boolean;
}) {
  if (input.preferredCityId) {
    const city = await prisma.city.findFirst({
      where: { id: input.preferredCityId, isActive: true },
      select: { id: true },
    });
    if (!city) throw new Error("Choose an active city.");
  }
  const uniqueGenreIds = [...new Set(input.genreIds)];
  const genreCount = await prisma.genre.count({
    where: { id: { in: uniqueGenreIds } },
  });
  if (genreCount !== uniqueGenreIds.length)
    throw new Error("One or more genres are unavailable.");
  await prisma.$transaction(async (tx) => {
    const preference = await tx.userPreference.upsert({
      where: { userId: input.userId },
      create: {
        userId: input.userId,
        preferredCityId: input.preferredCityId,
        preferredFormats: input.preferredFormats,
        emailUpdates: input.emailUpdates,
      },
      update: {
        preferredCityId: input.preferredCityId,
        preferredFormats: input.preferredFormats,
        emailUpdates: input.emailUpdates,
      },
      select: { id: true },
    });
    await tx.userPreferenceGenre.deleteMany({
      where: { preferenceId: preference.id },
    });
    if (uniqueGenreIds.length) {
      await tx.userPreferenceGenre.createMany({
        data: uniqueGenreIds.map((genreId) => ({
          preferenceId: preference.id,
          genreId,
        })),
      });
    }
  });
}
