import type {
  SeatMapData,
  SeatMapSeat,
} from "@/features/booking/lib/seat-map-types";
import { seatPreviewView } from "./seat-preview";

export type RecommendationMode =
  | "overall"
  | "immersive"
  | "value"
  | "comfort"
  | "premium"
  | "aisle"
  | "front"
  | "rear"
  | "accessible";
export type SeatMetrics = {
  distanceMeters: number;
  horizontalAngle: number;
  verticalAngle: number;
  screenCoverage: number;
  obstruction: number;
  comfort: number;
  price: number;
  preference: number;
  score: number;
  explanation: string[];
};
export type RecommendationProfile = {
  idealDistanceRatio: number;
  distanceToleranceRatio: number;
  idealVerticalAngle: number;
  weights: Partial<
    Record<keyof Omit<SeatMetrics, "explanation" | "score">, number>
  >;
};
export type SeatRecommendation = { seat: SeatMapSeat; metrics: SeatMetrics };
export type GroupRecommendation = {
  seats: SeatMapSeat[];
  score: number;
  explanation: string[];
};

const modes: Record<RecommendationMode, RecommendationProfile["weights"]> = {
  overall: {
    distanceMeters: 0.15,
    horizontalAngle: 0.17,
    verticalAngle: 0.1,
    screenCoverage: 0.12,
    obstruction: 0.12,
    comfort: 0.1,
    price: 0.08,
    preference: 0.16,
  },
  immersive: {
    distanceMeters: 0.08,
    horizontalAngle: 0.06,
    verticalAngle: 0.08,
    screenCoverage: 0.34,
    obstruction: 0.13,
    comfort: 0.08,
    price: 0.03,
    preference: 0.2,
  },
  value: {
    distanceMeters: 0.1,
    horizontalAngle: 0.1,
    verticalAngle: 0.07,
    screenCoverage: 0.08,
    obstruction: 0.1,
    comfort: 0.08,
    price: 0.32,
    preference: 0.15,
  },
  comfort: {
    distanceMeters: 0.13,
    horizontalAngle: 0.12,
    verticalAngle: 0.12,
    screenCoverage: 0.1,
    obstruction: 0.14,
    comfort: 0.24,
    price: 0.08,
    preference: 0.07,
  },
  premium: {
    distanceMeters: 0.1,
    horizontalAngle: 0.13,
    verticalAngle: 0.08,
    screenCoverage: 0.1,
    obstruction: 0.1,
    comfort: 0.25,
    price: 0.08,
    preference: 0.16,
  },
  aisle: {
    distanceMeters: 0.1,
    horizontalAngle: 0.1,
    verticalAngle: 0.08,
    screenCoverage: 0.08,
    obstruction: 0.1,
    comfort: 0.12,
    price: 0.08,
    preference: 0.34,
  },
  front: {
    distanceMeters: 0.08,
    horizontalAngle: 0.1,
    verticalAngle: 0.1,
    screenCoverage: 0.2,
    obstruction: 0.12,
    comfort: 0.08,
    price: 0.08,
    preference: 0.24,
  },
  rear: {
    distanceMeters: 0.12,
    horizontalAngle: 0.14,
    verticalAngle: 0.14,
    screenCoverage: 0.08,
    obstruction: 0.18,
    comfort: 0.12,
    price: 0.08,
    preference: 0.14,
  },
  accessible: {
    distanceMeters: 0.1,
    horizontalAngle: 0.12,
    verticalAngle: 0.08,
    screenCoverage: 0.08,
    obstruction: 0.1,
    comfort: 0.12,
    price: 0.06,
    preference: 0.38,
  },
};

export const recommendationLabels: Record<RecommendationMode, string> = {
  overall: "Best overall experience",
  immersive: "Most immersive experience",
  value: "Best value for money",
  comfort: "Comfortable viewing",
  premium: "Premium experience",
  aisle: "Aisle preference",
  front: "Front-row preference",
  rear: "Rear-row preference",
  accessible: "Accessible seating",
};

export const defaultRecommendationProfile: RecommendationProfile = {
  idealDistanceRatio: 0.52,
  distanceToleranceRatio: 0.4,
  idealVerticalAngle: 8,
  weights: {
    distanceMeters: 0.18,
    horizontalAngle: 0.17,
    verticalAngle: 0.12,
    screenCoverage: 0.13,
    obstruction: 0.12,
    comfort: 0.1,
    price: 0.08,
    preference: 0.1,
  },
};

export function profileForAuditorium(data: SeatMapData): RecommendationProfile {
  const ratio = data.layout.screen.widthMeters / data.layout.widthMeters;
  const largeFormat = ratio >= 0.78;
  const intimate = ratio <= 0.48;
  return {
    ...defaultRecommendationProfile,
    idealDistanceRatio: largeFormat ? 0.62 : intimate ? 0.46 : 0.52,
    distanceToleranceRatio: largeFormat ? 0.34 : 0.4,
    idealVerticalAngle: largeFormat ? 6 : 8,
  };
}

function clamp01(value: number) {
  return Math.max(0, Math.min(1, value));
}
function aisleDistance(seat: SeatMapSeat, data: SeatMapData) {
  return Math.min(
    ...data.layout.aisles.flatMap((aisle) =>
      aisle.points.map((point) =>
        Math.hypot(seat.xMeters - point.xMeters, seat.zMeters - point.zMeters),
      ),
    ),
    Infinity,
  );
}

export function scoreSeats(
  data: SeatMapData,
  mode: RecommendationMode = "overall",
  profileInput?: RecommendationProfile,
  preferences: Partial<
    Record<"aisle" | "front" | "rear" | "accessible" | "premium", boolean>
  > = {},
): SeatRecommendation[] {
  const profile = profileInput ?? profileForAuditorium(data);
  const { widthMeters, depthMeters, screen } = data.layout;
  const maxPrice = Math.max(
    1,
    ...data.layout.seats.map((seat) => Number(seat.priceMinor)),
  );
  const maxRow = Math.max(1, ...data.layout.rows.map((row) => row.sortOrder));
  return data.layout.seats
    .filter((seat) => seat.status === "AVAILABLE")
    .map((seat) => {
      const view = seatPreviewView(data.layout, seat);
      const distanceScore = clamp01(
        1 -
          Math.abs(
            view.distanceMeters - depthMeters * profile.idealDistanceRatio,
          ) /
            (depthMeters * profile.distanceToleranceRatio),
      );
      const horizontalAngle = clamp01(1 - Math.abs(view.horizontalAngle) / 65);
      const verticalAngle = clamp01(
        1 - Math.abs(view.verticalAngle - profile.idealVerticalAngle) / 45,
      );
      const screenCoverage = clamp01(
        (2 * Math.atan(screen.widthMeters / (2 * view.distanceMeters))) /
          (Math.PI / 2),
      );
      const nextRow = data.layout.seats
        .filter((other) => other.rowOrder === seat.rowOrder - 1)
        .sort(
          (a, b) =>
            Math.abs(a.xMeters - seat.xMeters) -
            Math.abs(b.xMeters - seat.xMeters),
        )[0];
      const obstruction = nextRow
        ? clamp01(1 - Math.max(0, nextRow.zMeters - seat.zMeters) * 0.12)
        : 0.85;
      const category = seat.category.name.toLowerCase();
      const comfort =
        seat.accessibility.wheelchair || seat.accessibility.companion
          ? 1
          : /reclin|lux|vip|premium|gold/.test(category)
            ? 1
            : /motion/.test(category)
              ? 0.78
              : 0.62;
      const price = 1 - Number(seat.priceMinor) / maxPrice;
      const activePreferences = Object.entries(preferences).filter(
        ([, active]) => active,
      );
      const preference = activePreferences.length
        ? activePreferences.reduce(
            (sum, [key]) =>
              sum +
              (key === "aisle"
                ? clamp01(
                    1 -
                      aisleDistance(seat, data) / Math.max(widthMeters / 2, 1),
                  )
                : key === "front"
                  ? 1 - seat.rowOrder / maxRow
                  : key === "rear"
                    ? seat.rowOrder / maxRow
                    : key === "accessible"
                      ? Number(
                          seat.accessibility.wheelchair ||
                            seat.accessibility.companion,
                        )
                      : comfort),
            0,
          ) / activePreferences.length
        : mode === "front"
          ? 1 - seat.rowOrder / maxRow
          : mode === "rear"
            ? seat.rowOrder / maxRow
            : mode === "accessible"
              ? Number(
                  seat.accessibility.wheelchair || seat.accessibility.companion,
                )
              : mode === "premium"
                ? comfort
                : mode === "aisle"
                  ? clamp01(
                      1 -
                        aisleDistance(seat, data) /
                          Math.max(widthMeters / 2, 1),
                    )
                  : 0.5;
      const metrics: SeatMetrics = {
        distanceMeters: view.distanceMeters,
        horizontalAngle: view.horizontalAngle,
        verticalAngle: view.verticalAngle,
        screenCoverage,
        obstruction,
        comfort,
        price,
        preference,
        score: 0,
        explanation: [],
      };
      const weights = { ...profile.weights, ...modes[mode] };
      const entries = Object.entries(weights) as [
        keyof Omit<SeatMetrics, "explanation" | "score">,
        number,
      ][];
      const totalWeight = entries.reduce((sum, [, weight]) => sum + weight, 0);
      const scores = {
        distanceMeters: distanceScore,
        horizontalAngle,
        verticalAngle,
        screenCoverage,
        obstruction,
        comfort,
        price,
        preference,
      };
      metrics.score = Math.round(
        (entries.reduce((sum, [key, weight]) => sum + scores[key] * weight, 0) /
          totalWeight) *
          100,
      );
      metrics.explanation = [
        `${view.distanceMeters.toFixed(1)} m from screen centre`,
        `${view.horizontalAngle.toFixed(1)}° horizontal and ${view.verticalAngle.toFixed(1)}° vertical view`,
        `${Math.round(screenCoverage * 100)}% screen angular coverage`,
        obstruction > 0.72
          ? "Low predicted obstruction"
          : "Some sightline risk from the row ahead",
        comfort > 0.8
          ? "Comfort focused seat category"
          : "Standard seat category",
      ];
      return { seat, metrics };
    })
    .sort((a, b) => b.metrics.score - a.metrics.score);
}

function pointSegmentDistance(
  point: { xMeters: number; zMeters: number },
  a: { xMeters: number; zMeters: number },
  b: { xMeters: number; zMeters: number },
) {
  const dx = b.xMeters - a.xMeters;
  const dz = b.zMeters - a.zMeters;
  const length = dx * dx + dz * dz;
  const t =
    length === 0
      ? 0
      : clamp01(
          ((point.xMeters - a.xMeters) * dx +
            (point.zMeters - a.zMeters) * dz) /
            length,
        );
  return Math.hypot(
    point.xMeters - (a.xMeters + t * dx),
    point.zMeters - (a.zMeters + t * dz),
  );
}

function segmentDistance(
  a: { xMeters: number; zMeters: number },
  b: { xMeters: number; zMeters: number },
  c: { xMeters: number; zMeters: number },
  d: { xMeters: number; zMeters: number },
) {
  const orientation = (p: typeof a, q: typeof a, r: typeof a) =>
    (q.xMeters - p.xMeters) * (r.zMeters - p.zMeters) -
    (q.zMeters - p.zMeters) * (r.xMeters - p.xMeters);
  const onSegment = (p: typeof a, q: typeof a, r: typeof a) =>
    q.xMeters <= Math.max(p.xMeters, r.xMeters) &&
    q.xMeters >= Math.min(p.xMeters, r.xMeters) &&
    q.zMeters <= Math.max(p.zMeters, r.zMeters) &&
    q.zMeters >= Math.min(p.zMeters, r.zMeters);
  const o1 = orientation(a, b, c),
    o2 = orientation(a, b, d),
    o3 = orientation(c, d, a),
    o4 = orientation(c, d, b);
  if (
    (o1 * o2 < 0 && o3 * o4 < 0) ||
    (o1 === 0 && onSegment(a, c, b)) ||
    (o2 === 0 && onSegment(a, d, b)) ||
    (o3 === 0 && onSegment(c, a, d)) ||
    (o4 === 0 && onSegment(c, b, d))
  )
    return 0;
  return Math.min(
    pointSegmentDistance(a, c, d),
    pointSegmentDistance(b, c, d),
    pointSegmentDistance(c, a, b),
    pointSegmentDistance(d, a, b),
  );
}

function crossesAisle(
  left: SeatMapSeat,
  right: SeatMapSeat,
  data: SeatMapData,
) {
  const start = { xMeters: left.xMeters, zMeters: left.zMeters };
  const end = { xMeters: right.xMeters, zMeters: right.zMeters };
  return data.layout.aisles.some((aisle) =>
    aisle.points
      .slice(1)
      .some(
        (point, index) =>
          segmentDistance(start, end, aisle.points[index], point) <
          aisle.widthMeters / 2 +
            Math.min(left.widthMeters ?? 0.66, right.widthMeters ?? 0.66) / 2,
      ),
  );
}

export function findSeatGroups(
  data: SeatMapData,
  recommendations: SeatRecommendation[],
  quantity: number,
  limit = 4,
): { groups: GroupRecommendation[]; availableCount: number } {
  if (!Number.isSafeInteger(quantity) || quantity < 1)
    return { groups: [], availableCount: recommendations.length };
  const ranked = new Map(recommendations.map((item) => [item.seat.id, item]));
  const candidates: GroupRecommendation[] = [];
  for (const row of data.layout.rows) {
    const available = recommendations
      .map((item) => item.seat)
      .filter((seat) => seat.rowId === row.id)
      .sort((a, b) => a.xMeters - b.xMeters);
    let run: SeatMapSeat[] = [];
    const add = () => {
      for (let start = 0; start + quantity <= run.length; start++) {
        const seats = run.slice(start, start + quantity);
        const wheelchairSeats = seats.filter(
          (seat) => seat.accessibility.wheelchair,
        );
        if (
          wheelchairSeats.some(
            (wheelchair) =>
              !seats.some(
                (seat) =>
                  seat.accessibility.companion &&
                  Math.abs(seat.xMeters - wheelchair.xMeters) < 2,
              ),
          )
        )
          continue;
        const score = Math.round(
          seats.reduce(
            (sum, seat) => sum + ranked.get(seat.id)!.metrics.score,
            0,
          ) / seats.length,
        );
        candidates.push({
          seats,
          score,
          explanation: [
            `Adjacent seats in row ${row.label}`,
            `Combined viewing score ${score} / 100`,
          ],
        });
      }
    };
    let previous: SeatMapSeat | undefined;
    for (const seat of available) {
      const gap =
        previous &&
        (crossesAisle(previous, seat, data) ||
          Math.abs(seat.xMeters - previous.xMeters) >
            (previous.widthMeters ?? 0.66) / 2 +
              (seat.widthMeters ?? 0.66) / 2 +
              0.65);
      if (gap) {
        add();
        run = [];
      }
      run.push(seat);
      previous = seat;
    }
    add();
  }
  candidates.sort((a, b) => b.score - a.score);
  return {
    groups: candidates.slice(0, limit),
    availableCount: recommendations.length,
  };
}
