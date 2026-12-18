import { describe, expect, it } from "vitest";
import {
  buildFormatLayout,
  formatPresets,
} from "@/features/auditorium/lib/format-presets";
import {
  findSeatGroups,
  profileForAuditorium,
  scoreSeats,
} from "@/features/auditorium/lib/recommendations";

describe("geometry seat recommendations", () => {
  it("scores available seats with geometry and explanations", () => {
    const data = buildFormatLayout("standard", formatPresets.standard);
    const scores = scoreSeats(data);
    expect(scores.length).toBe(
      data.layout.seats.filter((seat) => seat.status === "AVAILABLE").length,
    );
    for (const item of scores) {
      expect(item.metrics.score).toBeGreaterThanOrEqual(0);
      expect(item.metrics.score).toBeLessThanOrEqual(100);
      expect(item.metrics.distanceMeters).toBeGreaterThan(0);
      expect(item.metrics.explanation.length).toBeGreaterThan(3);
    }
    expect(scores.every((item) => item.seat.status === "AVAILABLE")).toBe(true);
  });

  it("uses a farther ideal distance for large format rooms", () => {
    const standard = buildFormatLayout("standard", formatPresets.standard);
    const large = buildFormatLayout("large", formatPresets.large);
    expect(profileForAuditorium(large).idealDistanceRatio).toBeGreaterThan(
      profileForAuditorium(standard).idealDistanceRatio,
    );
  });

  it.each([
    "overall",
    "immersive",
    "value",
    "comfort",
    "premium",
    "aisle",
    "front",
    "rear",
    "accessible",
  ] as const)("supports %s scoring", (mode) => {
    const result = scoreSeats(
      buildFormatLayout("standard", formatPresets.standard),
      mode,
    );
    expect(result[0].metrics.score).toBeGreaterThanOrEqual(
      result.at(-1)!.metrics.score,
    );
  });

  it("returns adjacent groups and reports when the requested size is unavailable", () => {
    const data = buildFormatLayout("standard", formatPresets.standard);
    const scored = scoreSeats(data);
    const result = findSeatGroups(data, scored, 3);
    expect(result.groups.length).toBeGreaterThan(0);
    for (const group of result.groups) {
      expect(group.seats).toHaveLength(3);
      expect(new Set(group.seats.map((seat) => seat.rowId)).size).toBe(1);
      expect(
        new Set(group.seats.map((seat) => Math.sign(seat.xMeters))).size,
      ).toBe(1);
      expect(
        Math.max(...group.seats.map((seat) => seat.xMeters)) -
          Math.min(...group.seats.map((seat) => seat.xMeters)),
      ).toBeLessThan(3);
    }
    const none = findSeatGroups(data, scored, 1000);
    expect(none.groups).toEqual([]);
    expect(none.availableCount).toBe(scored.length);
  });

  it("pairs wheelchair seats with a companion in a suggested group", () => {
    const data = buildFormatLayout("standard", formatPresets.standard);
    const { groups } = findSeatGroups(
      data,
      scoreSeats(data, "accessible"),
      2,
      100,
    );
    expect(
      groups.some(
        ({ seats }) =>
          seats.some((seat) => seat.accessibility.wheelchair) &&
          seats.some((seat) => seat.accessibility.companion),
      ),
    ).toBe(true);
  });
});
