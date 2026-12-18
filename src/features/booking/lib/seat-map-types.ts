import type { ScreenGeometryType } from "@/generated/prisma/client";
import type { SeatStatus } from "@/features/booking/lib/seat-selection";

export type SeatMapSeat = {
  id: string;
  rowId: string;
  rowLabel: string;
  rowOrder: number;
  code: string;
  seatNumber: number;
  xMeters: number;
  zMeters: number;
  yMeters?: number;
  seatHeightMeters?: number;
  widthMeters?: number;
  motionGroupId?: string;
  model?: "classic" | "motion" | "recliner" | "wheelchair";
  rotationDegrees?: [number, number, number];
  status: SeatStatus;
  priceMinor: string;
  category: {
    id: string;
    name: string;
    colorHex: string | null;
    isAccessible: boolean;
  };
  accessibility: {
    wheelchair: boolean;
    transfer: boolean;
    companion: boolean;
    extraLegroom: boolean;
    notes: string | null;
  };
};

export type SeatMapData = {
  showtimeId: string;
  startsAt: string;
  title: string;
  cinemaName: string;
  auditoriumName: string;
  currency: string;
  layout: {
    doors?: import("@/features/auditorium/components/room").RoomAppearance["doors"];
    widthMeters: number;
    depthMeters: number;
    heightMeters?: number;
    screen: {
      geometry: ScreenGeometryType;
      widthMeters: number;
      heightMeters: number;
      centerXMeters: number;
      centerYMeters?: number;
      centerZMeters: number;
      arcDegrees: number | null;
    };
    rows: {
      id: string;
      label: string;
      sortOrder: number;
      elevationMeters?: number;
    }[];
    aisles: {
      id: string;
      label: string;
      widthMeters: number;
      isStepFree: boolean;
      points: { xMeters: number; zMeters: number }[];
    }[];
    seats: SeatMapSeat[];
  };
};
