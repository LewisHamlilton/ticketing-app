import { describe, expect, it } from "vitest";
import {
  formatDateLabel,
  getDateKeys,
  getTodayKey,
  getZonedDayRange,
  isDateKey,
} from "@/features/movies/lib/dates";

describe("movie showtime date helpers", () => {
  it("rejects invalid or impossible local date keys", () => {
    expect(isDateKey("2026-02-29")).toBe(false);
    expect(isDateKey("2024-02-29")).toBe(true);
    expect(isDateKey("2026-2-03")).toBe(false);
  });

  it("computes day ranges in the cinema timezone", () => {
    const singapore = getZonedDayRange("2026-12-20", "Asia/Singapore");
    expect(singapore.start.toISOString()).toBe("2026-12-19T16:00:00.000Z");
    expect(singapore.end.toISOString()).toBe("2026-12-20T16:00:00.000Z");
    const mumbai = getZonedDayRange("2026-12-20", "Asia/Kolkata");
    expect(mumbai.start.toISOString()).toBe("2026-12-19T18:30:00.000Z");
  });

  it("accounts for daylight saving boundaries and builds date tabs", () => {
    const spring = getZonedDayRange("2026-03-08", "America/New_York");
    expect((spring.end.getTime() - spring.start.getTime()) / 3_600_000).toBe(
      23,
    );
    expect(getDateKeys("2026-12-20", 3)).toEqual([
      "2026-12-20",
      "2026-12-21",
      "2026-12-22",
    ]);
    expect(formatDateLabel("2026-12-20")).toContain("Dec");
    expect(
      getTodayKey("Asia/Singapore", new Date("2026-12-19T17:00:00.000Z")),
    ).toBe("2026-12-20");
  });
});
