import type {
  SeatMapData,
  SeatMapSeat,
} from "@/features/booking/lib/seat-map-types";
import type { RoomAppearance } from "../components/room";

export type FormatPreset = {
  name: string;
  technology: string;
  geometry: {
    width: number;
    height: number;
    depth: number;
    screen: SeatMapData["layout"]["screen"];
    rows: number;
    columnsPerBlock: number;
    seatWidth: number;
    seatGap: number;
    rowSpacing: number;
    rowRise: number;
    floorSlope: number;
    seatYaw: number;
    aisleWidth: number;
    groupSize: number;
    groupGap: number;
    seatModel: "classic" | "motion" | "recliner";
  };
  appearance: RoomAppearance;
  camera: { minDistance: number; maxDistance: number };
};

const geometry: FormatPreset["geometry"] = {
  width: 16,
  height: 7,
  depth: 20,
  screen: {
    geometry: "FLAT",
    widthMeters: 12,
    heightMeters: 4,
    centerXMeters: 0,
    centerYMeters: 3.3,
    centerZMeters: 0.8,
    arcDegrees: null,
  },
  rows: 10,
  columnsPerBlock: 7,
  seatWidth: 0.66,
  seatGap: 0.16,
  rowSpacing: 1.22,
  rowRise: 0.13,
  floorSlope: 0.035,
  seatYaw: 180,
  aisleWidth: 1.4,
  groupSize: 1,
  groupGap: 0,
  seatModel: "classic",
};

function preset(
  name: string,
  technology: string,
  config: Partial<Omit<typeof geometry, "screen">> & {
    screen?: Partial<typeof geometry.screen>;
  },
  tint: string,
): FormatPreset {
  const room = {
    ...geometry,
    ...config,
    screen: { ...geometry.screen, ...config.screen },
  };
  return {
    name,
    technology,
    geometry: room,
    appearance: {
      lighting: {
        ambient: "#eee8ff",
        floorBounce: tint,
        key: "#ffd9bd",
        ambientIntensity: 2.4,
        keyIntensity: 1.85,
      },
    },
    camera: {
      minDistance: 1.2,
      maxDistance: Math.max(room.width, room.depth) * 3,
    },
  };
}

export const formatPresets: Record<string, FormatPreset> = {
  standard: preset("Standard multiplex", "Digital projection", {}, "#552730"),
  large: preset(
    "Large format · IMAX style",
    "Large format digital projection",
    {
      width: 24,
      height: 11,
      depth: 25,
      rows: 12,
      columnsPerBlock: 11,
      rowSpacing: 1.35,
      rowRise: 0.27,
      screen: {
        geometry: "CURVED",
        widthMeters: 20,
        heightMeters: 8,
        centerYMeters: 5.1,
        arcDegrees: 34,
      },
    },
    "#253b66",
  ),
  laser: preset(
    "IMAX Laser style",
    "Large format laser projection",
    {
      width: 25,
      height: 12,
      depth: 27,
      rows: 13,
      columnsPerBlock: 12,
      rowSpacing: 1.42,
      rowRise: 0.29,
      screen: {
        geometry: "CURVED",
        widthMeters: 22,
        heightMeters: 8.5,
        centerYMeters: 5.5,
        arcDegrees: 42,
      },
    },
    "#243558",
  ),
  dolby: preset(
    "Dolby Cinema style",
    "Laser projection and immersive audio",
    {
      width: 20,
      height: 9,
      depth: 23,
      rows: 10,
      columnsPerBlock: 8,
      rowSpacing: 1.62,
      rowRise: 0.22,
      seatWidth: 0.84,
      seatModel: "recliner",
      screen: { widthMeters: 17, heightMeters: 5.8, centerYMeters: 4.3 },
    },
    "#332450",
  ),
  motion: preset(
    "4DX motion seating",
    "Digital projection with motion seating",
    {
      width: 19,
      depth: 23,
      rows: 10,
      columnsPerBlock: 8,
      groupSize: 4,
      groupGap: 0.44,
      seatWidth: 0.77,
      seatModel: "motion",
      rowSpacing: 1.58,
    },
    "#482f1f",
  ),
  mx4d: preset(
    "MX4D style",
    "Digital projection with motion seating",
    {
      width: 17,
      depth: 22,
      rows: 9,
      columnsPerBlock: 8,
      groupSize: 4,
      groupGap: 0.32,
      seatWidth: 0.73,
      seatModel: "motion",
      rowSpacing: 1.62,
      rowRise: 0.19,
    },
    "#31463f",
  ),
  panoramic: preset(
    "ScreenX panoramic",
    "Front and side projection",
    {
      width: 19,
      height: 8,
      depth: 23,
      rows: 11,
      columnsPerBlock: 9,
      rowSpacing: 1.35,
      screen: {
        geometry: "PANORAMIC",
        widthMeters: 17,
        heightMeters: 4.7,
        centerYMeters: 3.7,
      },
    },
    "#22485b",
  ),
  vip: preset(
    "VIP and Gold Class",
    "Digital projection",
    {
      width: 14,
      depth: 18,
      rows: 6,
      columnsPerBlock: 4,
      groupSize: 2,
      groupGap: 0.45,
      seatWidth: 1,
      seatGap: 0.26,
      rowSpacing: 1.85,
      aisleWidth: 1.8,
      seatModel: "recliner",
      screen: { widthMeters: 10, centerYMeters: 3.2 },
    },
    "#65452d",
  ),
  recliner: preset(
    "Recliner auditorium",
    "Digital projection",
    {
      width: 18,
      depth: 21,
      rows: 8,
      columnsPerBlock: 7,
      seatWidth: 0.93,
      rowSpacing: 1.8,
      seatModel: "recliner",
      screen: { widthMeters: 14 },
    },
    "#542939",
  ),
  custom: preset(
    "Independent custom cinema",
    "Flexible projection",
    {
      width: 12,
      height: 5.8,
      depth: 15,
      rows: 7,
      columnsPerBlock: 5,
      seatWidth: 0.64,
      seatYaw: 176,
      aisleWidth: 1.3,
      rowSpacing: 1.15,
      rowRise: 0.11,
      floorSlope: 0.02,
      screen: {
        widthMeters: 8,
        heightMeters: 3.2,
        centerXMeters: 0.25,
        centerYMeters: 2.7,
        centerZMeters: 0.6,
      },
    },
    "#594037",
  ),
};

export function buildFormatLayout(
  id: string,
  format: FormatPreset,
): SeatMapData {
  const g = format.geometry;
  const { minDistance, maxDistance } = format.camera;
  if (
    ![g.rows, g.columnsPerBlock, g.groupSize].every(
      (value) => Number.isSafeInteger(value) && value > 0,
    ) ||
    ![g.seatWidth, g.rowSpacing, g.aisleWidth, minDistance].every(
      (value) => Number.isFinite(value) && value > 0,
    ) ||
    ![g.seatGap, g.rowRise, g.floorSlope, g.groupGap].every(
      (value) => Number.isFinite(value) && value >= 0,
    ) ||
    !Number.isFinite(maxDistance) ||
    maxDistance <= minDistance
  ) {
    throw new Error(
      "Invalid seat spacing, row configuration, or camera bounds.",
    );
  }
  const firstRow =
    g.screen.centerZMeters + Math.max(3.3, g.screen.heightMeters * 0.7);
  const rows = Array.from({ length: g.rows }, (_, i) => ({
    id: `${id}-row-${i}`,
    label: String.fromCharCode(65 + i),
    sortOrder: i,
    elevationMeters: i * (g.rowRise + g.rowSpacing * g.floorSlope),
  }));
  const seats = rows.flatMap((row) =>
    [-1, 1].flatMap((side) =>
      Array.from({ length: g.columnsPerBlock }, (_, index): SeatMapSeat => {
        const wheelchair = row.sortOrder === 0 && index === 0;
        const companion = row.sortOrder === 0 && index === 1;
        const reservedWidth = Math.max(0, 0.88 - g.seatWidth);
        const seatNumber =
          side === -1
            ? g.columnsPerBlock - index
            : g.columnsPerBlock + index + 1;
        const distance =
          g.aisleWidth / 2 +
          g.seatWidth / 2 +
          0.08 +
          index * (g.seatWidth + g.seatGap) +
          Math.floor(index / g.groupSize) * g.groupGap;
        return {
          id: `${row.id}-seat-${seatNumber}`,
          rowId: row.id,
          rowLabel: row.label,
          rowOrder: row.sortOrder,
          code: `${row.label}${seatNumber}`,
          seatNumber,
          xMeters:
            side *
            (distance +
              (row.sortOrder === 0
                ? wheelchair
                  ? reservedWidth / 2
                  : reservedWidth
                : 0)),
          yMeters: row.elevationMeters,
          zMeters: firstRow + row.sortOrder * g.rowSpacing,
          rotationDegrees: [0, g.seatYaw, 0],
          widthMeters: wheelchair ? Math.max(0.88, g.seatWidth) : g.seatWidth,
          model: wheelchair ? "wheelchair" : g.seatModel,
          motionGroupId:
            !wheelchair && g.seatModel === "motion"
              ? `${row.id}-${side}-${Math.floor(index / g.groupSize)}`
              : undefined,
          status: "AVAILABLE",
          priceMinor: g.seatModel === "classic" ? "1200" : "1800",
          category: {
            id: wheelchair
              ? "wheelchair"
              : companion
                ? "companion"
                : g.seatModel,
            name: wheelchair
              ? "Wheelchair space"
              : companion
                ? "Companion"
                : g.seatModel === "motion"
                  ? "Motion seat"
                  : g.seatModel === "recliner"
                    ? "Recliner"
                    : "Standard",
            colorHex: wheelchair
              ? "#6ea7aa"
              : companion
                ? "#91c08d"
                : g.seatModel === "motion"
                  ? "#aa6553"
                  : g.seatModel === "recliner"
                    ? "#ad627c"
                    : "#807f9e",
            isAccessible: wheelchair || companion,
          },
          accessibility: {
            wheelchair,
            companion,
            transfer: false,
            extraLegroom: wheelchair,
            notes: null,
          },
        };
      }),
    ),
  );
  const layout: SeatMapData["layout"] = {
    widthMeters: g.width,
    heightMeters: g.height,
    depthMeters: g.depth,
    screen: g.screen,
    aisles: [
      {
        id: "front",
        label: "Front walkway",
        widthMeters: 1.2,
        isStepFree: true,
        points: [
          { xMeters: -g.width / 2 + 0.3, zMeters: firstRow - 1.2 },
          { xMeters: g.width / 2 - 0.3, zMeters: firstRow - 1.2 },
        ],
      },
      {
        id: "center",
        label: "Center aisle",
        widthMeters: g.aisleWidth,
        isStepFree: false,
        points: [
          { xMeters: 0, zMeters: 2 },
          { xMeters: 0, zMeters: g.depth - 1 },
        ],
      },
    ],
    rows,
    seats,
  };
  validateFormatLayout(layout);
  return {
    showtimeId: `preset-${id}`,
    startsAt: "2026-01-01T00:00:00Z",
    title: "Illustrative cinema layout",
    cinemaName: "Development gallery",
    auditoriumName: format.name,
    currency: "SGD",
    layout,
  };
}

export function validateFormatLayout(layout: SeatMapData["layout"]) {
  const {
    widthMeters: width,
    heightMeters: height = 8,
    depthMeters: depth,
    screen,
    seats,
    aisles,
  } = layout;
  if (
    ![width, height, depth].every(
      (value) => Number.isFinite(value) && value > 0,
    )
  )
    throw new Error("Invalid room dimensions.");
  const screenY = screen.centerYMeters ?? 4;
  if (
    ![
      screen.widthMeters,
      screen.heightMeters,
      screen.centerXMeters,
      screenY,
      screen.centerZMeters,
    ].every(Number.isFinite) ||
    (screen.arcDegrees !== null &&
      (!Number.isFinite(screen.arcDegrees) ||
        screen.arcDegrees <= 0 ||
        screen.arcDegrees >= 180)) ||
    screen.widthMeters <= 0 ||
    screen.heightMeters <= 0 ||
    Math.abs(screen.centerXMeters) + screen.widthMeters / 2 > width / 2 ||
    screenY - screen.heightMeters / 2 < 0 ||
    screenY + screen.heightMeters / 2 > height ||
    screen.centerZMeters < 0 ||
    screen.centerZMeters >= depth
  ) {
    throw new Error("Projection screen is outside the room.");
  }
  const ids = new Set<string>();
  const bounds = seats.map((seat) => {
    const {
      xMeters: x,
      zMeters: z,
      yMeters: y = 0,
      widthMeters: w = 0.66,
    } = seat;
    const yaw = ((seat.rotationDegrees?.[1] ?? 180) * Math.PI) / 180;
    const halfDepth = seat.model === "wheelchair" ? 0.4 : 0.48;
    const hx =
      (Math.abs(Math.cos(yaw)) * w) / 2 + Math.abs(Math.sin(yaw)) * halfDepth;
    const hz =
      (Math.abs(Math.sin(yaw)) * w) / 2 + Math.abs(Math.cos(yaw)) * halfDepth;
    if (
      ids.has(seat.id) ||
      ![x, y, z, w, yaw].every(Number.isFinite) ||
      w <= 0 ||
      Math.abs(x) + hx > width / 2 ||
      z - hz < 0 ||
      z + hz > depth ||
      y < 0 ||
      y + 1.2 > height
    ) {
      throw new Error(
        `Invalid seat coordinates or duplicate ID for ${seat.code}.`,
      );
    }
    ids.add(seat.id);
    if (
      aisles.some((aisle) =>
        aisle.points.slice(1).some((end, i) => {
          const start = aisle.points[i];
          // Preset corridors run along the room axes.
          const padX =
            start.xMeters === end.xMeters ? aisle.widthMeters / 2 : 0;
          const padZ =
            start.zMeters === end.zMeters ? aisle.widthMeters / 2 : 0;
          return (
            x + hx > Math.min(start.xMeters, end.xMeters) - padX &&
            x - hx < Math.max(start.xMeters, end.xMeters) + padX &&
            z + hz > Math.min(start.zMeters, end.zMeters) - padZ &&
            z - hz < Math.max(start.zMeters, end.zMeters) + padZ
          );
        }),
      )
    )
      throw new Error(`Seat ${seat.code} overlaps an aisle.`);
    return { x, z, hx, hz, code: seat.code };
  });
  bounds.forEach((a, i) => {
    for (let j = 0; j < i; j++) {
      const b = bounds[j];
      if (
        Math.abs(a.x - b.x) < a.hx + b.hx &&
        Math.abs(a.z - b.z) < a.hz + b.hz
      )
        throw new Error(`Seats ${a.code} and ${b.code} overlap.`);
    }
  });
}
