import { schema, doors } from "@/features/admin/plan";
import "server-only";
import { prisma } from "@/server/db/client";
import {
  getEffectiveSeatStatus,
  validateSeatSelection,
} from "@/features/booking/lib/seat-selection";
import type { SeatMapData } from "@/features/booking/lib/seat-map-types";

export async function getSeatMapData(showtimeId: string, now = new Date()) {
  const showtime = await prisma.showtime.findFirst({
    where: { id: showtimeId, status: "SCHEDULED" },
    include: {
      movie: { select: { title: true } },
      event: { select: { title: true } },
      auditorium: {
        select: {
          name: true,
          cinema: { select: { name: true } },
          eventVenue: { select: { name: true } },
        },
      },
      layoutVersion: {
        include: {
          rows: { orderBy: { sortOrder: "asc" } },
          aisles: {
            include: { points: { orderBy: { sortOrder: "asc" } } },
          },
          seats: {
            include: {
              row: true,
              category: true,
              showtimeSeats: {
                where: { showtimeId },
                include: {
                  hold: { select: { status: true, expiresAt: true } },
                },
              },
            },
          },
        },
      },
    },
  });
  if (!showtime || showtime.layoutVersion.status !== "PUBLISHED") return null;

  const layout = showtime.layoutVersion;
  const plan = schema.safeParse(layout.blueprint);
  const seats = [...layout.seats]
    .sort(
      (left, right) =>
        left.row.sortOrder - right.row.sortOrder ||
        left.seatNumber - right.seatNumber,
    )
    .map((seat) => {
      const inventory = seat.showtimeSeats[0];
      const status =
        !seat.isEnabled || !inventory
          ? "DISABLED"
          : getEffectiveSeatStatus(inventory.status, inventory.hold, now);
      return {
        id: seat.id,
        model: plan.data?.seats[Number(seat.id.split("_").at(-1))]?.model,
        rowId: seat.rowId,
        rowLabel: seat.row.label,
        rowOrder: seat.row.sortOrder,
        code: seat.code,
        seatNumber: seat.seatNumber,
        xMeters: Number(seat.positionXMeters),
        zMeters: Number(seat.positionZMeters),
        yMeters: Number(seat.positionYMeters),
        rotationDegrees: [
          Number(seat.rotationXDegrees),
          Number(seat.rotationYDegrees),
          Number(seat.rotationZDegrees),
        ] as [number, number, number],
        status,
        priceMinor: inventory?.priceMinor.toString() ?? "0",
        category: {
          id: seat.category.id,
          name: seat.category.name,
          colorHex: seat.category.colorHex,
          isAccessible: seat.category.isAccessible,
        },
        accessibility: {
          wheelchair: seat.isWheelchairAccessible,
          transfer: seat.isTransferSeat,
          companion: seat.isCompanionSeat,
          extraLegroom: seat.hasExtraLegroom,
          notes: seat.accessibilityNotes,
        },
      };
    });

  const data: SeatMapData = {
    showtimeId: showtime.id,
    startsAt: showtime.startsAt.toISOString(),
    title: showtime.movie?.title ?? showtime.event?.title ?? "Event",
    cinemaName:
      showtime.auditorium.cinema?.name ??
      showtime.auditorium.eventVenue?.name ??
      "Event venue",
    auditoriumName: showtime.auditorium.name,
    currency: showtime.currency,
    layout: {
      doors: plan.data ? doors(plan.data) : undefined,
      widthMeters: Number(layout.widthMeters),
      heightMeters: Number(layout.heightMeters),
      depthMeters: Number(layout.depthMeters),
      screen: {
        geometry: layout.screenGeometry,
        widthMeters: Number(layout.screenWidthMeters),
        heightMeters: Number(layout.screenHeightMeters),
        centerYMeters: Number(layout.screenCenterYMeters),
        centerXMeters: Number(layout.screenCenterXMeters),
        centerZMeters: Number(layout.screenCenterZMeters),
        arcDegrees: layout.screenArcDegrees
          ? Number(layout.screenArcDegrees)
          : null,
      },
      rows: layout.rows.map(({ id, label, sortOrder, elevationYMeters }) => ({
        id,
        label,
        sortOrder,
        elevationMeters: Number(elevationYMeters),
      })),
      aisles: layout.aisles.map((aisle) => ({
        id: aisle.id,
        label: aisle.label,
        widthMeters: Number(aisle.widthMeters),
        isStepFree: aisle.isStepFree,
        points: aisle.points.map((point) => ({
          xMeters: Number(point.xMeters),
          zMeters: Number(point.zMeters),
        })),
      })),
      seats,
    },
  };
  return data;
}

export async function validateShowtimeSeatSelection(
  showtimeId: string,
  selectedSeatIds: string[],
) {
  const seatMap = await getSeatMapData(showtimeId);
  if (!seatMap) return null;
  const validation = validateSeatSelection(
    selectedSeatIds,
    seatMap.layout.seats,
  );
  return {
    ...validation,
    seatStatuses: selectedSeatIds.map((seatId) => {
      const seat = seatMap.layout.seats.find((item) => item.id === seatId);
      return { seatId, status: seat?.status ?? "DISABLED" };
    }),
    currency: seatMap.currency,
  };
}
