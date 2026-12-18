import { describe, expect, it } from "vitest";
import {
  getEffectiveSeatStatus,
  validateSeatSelection,
} from "@/features/booking/lib/seat-selection";
import { createSeatSelectionStore } from "@/features/booking/store/seat-selection-store";

describe("seat availability and selection rules", () => {
  const now = new Date("2026-12-20T10:00:00.000Z");

  it("maps inventory statuses and releases expired holds for availability reads", () => {
    expect(getEffectiveSeatStatus("AVAILABLE", null, now)).toBe("AVAILABLE");
    expect(getEffectiveSeatStatus("BOOKED", null, now)).toBe("BOOKED");
    expect(getEffectiveSeatStatus("BLOCKED", null, now)).toBe("DISABLED");
    expect(
      getEffectiveSeatStatus(
        "HELD",
        { status: "ACTIVE", expiresAt: "2026-12-20T09:59:00.000Z" },
        now,
      ),
    ).toBe("AVAILABLE");
    expect(
      getEffectiveSeatStatus(
        "HELD",
        { status: "ACTIVE", expiresAt: "2026-12-20T10:01:00.000Z" },
        now,
      ),
    ).toBe("HELD");
    expect(
      getEffectiveSeatStatus(
        "HELD",
        { status: "RELEASED", expiresAt: "2026-12-20T10:01:00.000Z" },
        now,
      ),
    ).toBe("AVAILABLE");
    expect(
      getEffectiveSeatStatus(
        "HELD",
        { status: "CONVERTED", expiresAt: "2026-12-20T10:01:00.000Z" },
        now,
      ),
    ).toBe("BOOKED");
  });

  it("validates selected IDs and computes a minor-unit subtotal", () => {
    const seats = [
      { id: "standard", status: "AVAILABLE" as const, priceMinor: "1500" },
      { id: "premium", status: "AVAILABLE" as const, priceMinor: "2000" },
      { id: "booked", status: "BOOKED" as const, priceMinor: "1500" },
    ];
    expect(validateSeatSelection(["standard", "premium"], seats)).toEqual({
      valid: true,
      invalidSeatIds: [],
      subtotalMinor: 3500n,
    });
    expect(validateSeatSelection(["unknown", "booked"], seats)).toEqual({
      valid: false,
      invalidSeatIds: ["unknown", "booked"],
      subtotalMinor: 0n,
    });
    expect(validateSeatSelection([], seats).valid).toBe(false);
  });

  it("selects, deselects, applies quantity limits, and scopes IDs by showtime", () => {
    const store = createSeatSelectionStore();
    const seats = [
      {
        id: "A1",
        rowId: "A",
        rowLabel: "A",
        rowOrder: 0,
        code: "A1",
        seatNumber: 1,
        xMeters: -1,
        zMeters: 3,
        status: "AVAILABLE" as const,
        priceMinor: "1500",
        category: {
          id: "std",
          name: "Standard",
          colorHex: null,
          isAccessible: false,
        },
        accessibility: {
          wheelchair: false,
          transfer: false,
          companion: false,
          extraLegroom: false,
          notes: null,
        },
      },
      {
        id: "A2",
        rowId: "A",
        rowLabel: "A",
        rowOrder: 0,
        code: "A2",
        seatNumber: 2,
        xMeters: 1,
        zMeters: 3,
        status: "AVAILABLE" as const,
        priceMinor: "1500",
        category: {
          id: "std",
          name: "Standard",
          colorHex: null,
          isAccessible: false,
        },
        accessibility: {
          wheelchair: false,
          transfer: false,
          companion: false,
          extraLegroom: false,
          notes: null,
        },
      },
      {
        id: "A3",
        rowId: "A",
        rowLabel: "A",
        rowOrder: 0,
        code: "A3",
        seatNumber: 3,
        xMeters: 2,
        zMeters: 3,
        status: "BOOKED" as const,
        priceMinor: "1500",
        category: {
          id: "std",
          name: "Standard",
          colorHex: null,
          isAccessible: false,
        },
        accessibility: {
          wheelchair: false,
          transfer: false,
          companion: false,
          extraLegroom: false,
          notes: null,
        },
      },
    ];
    store.getState().replaceInventory("showtime-one", seats);
    expect(store.getState().toggleSeat("A1", 1)).toBe("selected");
    expect(store.getState().toggleSeat("A2", 1)).toBe("limit");
    expect(store.getState().toggleSeat("A3", 2)).toBe("unavailable");
    expect(store.getState().toggleSeat("missing", 2)).toBe("missing");
    expect(store.getState().toggleSeat("A1", 1)).toBe("deselected");
    store.getState().toggleSeat("A2", 2);
    store.getState().replaceInventory("showtime-two", seats);
    expect(store.getState().selectedSeatIds).toEqual([]);
    expect(store.getState().showtimeId).toBe("showtime-two");
  });

  it("removes a client selection when reconciled inventory becomes held", () => {
    const store = createSeatSelectionStore();
    const available = {
      id: "A1",
      rowId: "A",
      rowLabel: "A",
      rowOrder: 0,
      code: "A1",
      seatNumber: 1,
      xMeters: 0,
      zMeters: 2,
      status: "AVAILABLE" as const,
      priceMinor: "1500",
      category: {
        id: "std",
        name: "Standard",
        colorHex: null,
        isAccessible: false,
      },
      accessibility: {
        wheelchair: false,
        transfer: false,
        companion: false,
        extraLegroom: false,
        notes: null,
      },
    };
    store.getState().replaceInventory("showtime-one", [available]);
    store.getState().toggleSeat("A1", 1);
    store.getState().reconcileInventory([{ ...available, status: "HELD" }]);
    expect(store.getState().selectedSeatIds).toEqual([]);
    expect(store.getState().seatsById.A1.status).toBe("HELD");
  });
});
