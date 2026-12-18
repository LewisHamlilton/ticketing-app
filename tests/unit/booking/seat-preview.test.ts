import { describe, expect, it } from "vitest";
import {
  buildFormatLayout,
  formatPresets,
} from "@/features/auditorium/lib/format-presets";
import { seatPreviewView } from "@/features/auditorium/lib/seat-preview";

const { layout } = buildFormatLayout("standard", formatPresets.standard);
const findSeat = (code: string) =>
  layout.seats.find((seat) => seat.code === code)!;

describe("seat preview geometry", () => {
  it.each(["A7", "E7", "J7", "A1", "H7"])(
    "calculates a unique eye position for %s",
    (code) => {
      const seat = findSeat(code);
      const view = seatPreviewView(layout, seat);
      expect(view.position.x).toBeCloseTo(seat.xMeters);
      expect(view.position.y).toBeCloseTo((seat.yMeters ?? 0) + 1.18);
      expect(view.position.z).toBeCloseTo(seat.zMeters - 0.07);
      expect(view.target.toArray()).toEqual([
        layout.screen.centerXMeters,
        layout.screen.centerYMeters,
        layout.screen.centerZMeters,
      ]);
      expect(view.distanceMeters).toBeCloseTo(
        view.position.distanceTo(view.target),
      );
    },
  );

  it("distinguishes front, middle, rear, corner, and elevated views", () => {
    const front = seatPreviewView(layout, findSeat("A7"));
    const middle = seatPreviewView(layout, findSeat("E7"));
    const rear = seatPreviewView(layout, findSeat("J7"));
    const corner = seatPreviewView(layout, findSeat("A1"));
    expect(front.distanceMeters).toBeLessThan(middle.distanceMeters);
    expect(middle.distanceMeters).toBeLessThan(rear.distanceMeters);
    expect(Math.abs(front.horizontalAngle)).toBeLessThan(
      Math.abs(corner.horizontalAngle),
    );
    expect(rear.position.y).toBeGreaterThan(front.position.y);
    expect(front.verticalAngle).toBeGreaterThan(rear.verticalAngle);
  });

  it("uses row elevation when the seat has no world elevation and applies configurable optics", () => {
    const seat = {
      ...findSeat("E7"),
      yMeters: undefined,
      seatHeightMeters: 0.62,
      rotationDegrees: [0, 90, 0] as [number, number, number],
    };
    const view = seatPreviewView(layout, seat, {
      eyeHeightAboveSeatMeters: 0.8,
      verticalFovDegrees: 65,
    });
    expect(view.position.y).toBeCloseTo(
      (layout.rows[4].elevationMeters ?? 0) + 1.42,
    );
    expect(view.position.x).toBeCloseTo(seat.xMeters + 0.07);
    expect(view.fov).toBe(65);
    expect(Math.abs(view.horizontalAngle)).toBeGreaterThan(60);
  });
});
