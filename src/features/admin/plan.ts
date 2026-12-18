import { z } from "zod";
import {
  formatPresets,
  validateFormatLayout,
} from "@/features/auditorium/lib/format-presets";
import type { SeatMapData } from "@/features/booking/lib/seat-map-types";
const coord = z.number().min(-100).max(100);
const size = z.number().min(1).max(100);
const chair = z.object({
  row: z.number().int().min(0).max(25),
  x: coord,
  z: coord,
  category: z.string().min(1).max(100),
  model: z.enum(["classic", "recliner", "wheelchair", "motion"]),
});
export const schema = z.object({
  width: size,
  height: size,
  depth: size,
  screenWidth: size,
  screenHeight: size,
  arc: z.number().min(0).max(170),
  panorama: z.boolean(),
  entrance: coord,
  exit: coord,
  aisles: z.array(coord).max(8),
  aisleWidth: z.number().min(0.6).max(5),
  rows: z.number().int().min(1).max(26),
  columns: z.number().int().min(1).max(50),
  pitch: z.number().min(0.7).max(4),
  spacing: z.number().min(1).max(6),
  rise: z.number().min(0).max(2),
  slope: z.number().min(0).max(0.5),
  seats: z.array(chair).max(600),
});
export type Plan = z.infer<typeof schema>;
export type Category = {
  id: string;
  name: string;
  isAccessible: boolean;
  colorHex: string | null;
};
export function generate(
  p: Plan,
  category: string,
  model: Plan["seats"][number]["model"] = "classic",
) {
  schema.parse({ ...p, seats: [] });
  const seats: Plan["seats"] = [];
  for (let row = 0; row < p.rows; row++) {
    const positions = Array.from(
      { length: 301 },
      (_, i) => (i - 150 + (p.columns % 2 ? 0 : 0.5)) * p.pitch,
    )
      .filter((x) =>
        p.aisles.every((a) => Math.abs(x - a) >= p.aisleWidth / 2 + 0.35),
      )
      .sort((a, b) => Math.abs(a) - Math.abs(b))
      .slice(0, p.columns)
      .sort((a, b) => a - b);
    for (const x of positions)
      seats.push({
        row,
        x: +x.toFixed(3),
        z: +(4 + row * p.spacing).toFixed(3),
        category,
        model,
      });
  }
  return { ...p, seats };
}
export function preset(key: string, category: string): Plan {
  const g = formatPresets[key].geometry;
  return generate(
    {
      width: g.width,
      height: g.height,
      depth: g.depth,
      screenWidth: g.screen.widthMeters,
      screenHeight: g.screen.heightMeters,
      arc: g.screen.arcDegrees ?? 0,
      panorama: g.screen.geometry === "PANORAMIC",
      entrance: 0,
      exit: -g.width / 2 + 1,
      aisles: [0],
      aisleWidth: g.aisleWidth,
      rows: g.rows,
      columns: g.columnsPerBlock * 2,
      pitch: g.seatWidth + g.seatGap,
      spacing: g.rowSpacing,
      rise: g.rowRise,
      slope: g.floorSlope,
      seats: [],
    },
    category,
    g.seatModel,
  );
}
export function doors(p: Plan) {
  return (["entrance", "exit"] as const).map((kind) => ({
    id: kind,
    kind,
    facesRear: kind === "exit",
    position: [p[kind], 0, kind === "exit" ? 0 : p.depth] as [
      number,
      number,
      number,
    ],
  }));
}
export function materialize(p: Plan, categories: Category[]): SeatMapData {
  const rows = Array.from({ length: p.rows }, (_, i) => ({
    id: String(i),
    label: String.fromCharCode(65 + i),
    sortOrder: i,
    elevationMeters: i * (p.rise + p.spacing * p.slope),
  }));
  return {
    title: "Studio preview",
    auditoriumName: "Draft",
    cinemaName: "Studio",
    currency: "SGD",
    startsAt: "",
    showtimeId: "draft",
    layout: {
      widthMeters: p.width,
      heightMeters: p.height,
      depthMeters: p.depth,
      rows,
      screen: {
        geometry: p.panorama ? "PANORAMIC" : p.arc ? "CURVED" : "FLAT",
        widthMeters: p.screenWidth,
        heightMeters: p.screenHeight,
        centerXMeters: 0,
        centerYMeters: p.screenHeight / 2 + 1,
        centerZMeters: 0.8,
        arcDegrees: p.arc || (p.panorama ? 30 : null),
      },
      aisles: p.aisles.map((x, i) => ({
        id: String(i),
        label: "Aisle " + (i + 1),
        isStepFree: false,
        widthMeters: p.aisleWidth,
        points: [1, p.depth].map((z) => ({ xMeters: x, zMeters: z })),
      })),
      seats: p.seats.map((s, i) => {
        const row = rows[s.row];
        const n = p.seats.filter(
          (t, j) => t.row === s.row && (t.x < s.x || (t.x === s.x && j <= i)),
        ).length;
        return {
          id: String(i),
          rowLabel: row?.label ?? "?",
          rowOrder: s.row,
          rowId: String(s.row),
          code: (row?.label ?? "?") + n,
          seatNumber: n,
          xMeters: s.x,
          zMeters: s.z,
          yMeters: row?.elevationMeters,
          model: s.model,
          widthMeters: s.model === "wheelchair" ? 0.88 : 0.66,
          rotationDegrees: [0, 180, 0],
          category:
            categories.find((c) => c.id === s.category) ?? categories[0],
          accessibility: {
            wheelchair: s.model === "wheelchair",
            transfer: false,
            companion: false,
            extraLegroom: s.model === "recliner",
            notes: null,
          },
          status: "AVAILABLE",
          priceMinor: "0",
        };
      }),
    },
  };
}
export function validate(p: Plan, c: Category[]) {
  if (!schema.safeParse(p).success)
    throw Error("Check dimensions, row counts and the 600 seat limit.");
  if (
    !p.seats.length ||
    p.seats.some(
      (s) => s.row >= p.rows || s.z < 2 || !c.some((k) => k.id === s.category),
    )
  )
    throw Error("Check seat rows, categories and screen clearance.");
  if (
    [p.exit, p.entrance].some((x) => Math.abs(x) + 0.8 > p.width / 2) ||
    p.aisles.some(
      (a, i) =>
        Math.abs(a) + p.aisleWidth / 2 > p.width / 2 ||
        p.aisles.slice(i + 1).some((b) => Math.abs(a - b) < p.aisleWidth),
    )
  )
    throw Error("Check door and aisle positions.");
  validateFormatLayout(materialize(p, c).layout);
}
