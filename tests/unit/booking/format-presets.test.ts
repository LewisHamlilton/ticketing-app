import { describe, expect, it } from "vitest";
import {
  buildFormatLayout,
  formatPresets,
  validateFormatLayout,
} from "@/features/auditorium/lib/format-presets";
import { createSeatSelectionStore } from "@/features/booking/store/seat-selection-store";

describe("cinema format presets", () => {
  it.each(Object.entries(formatPresets))(
    "validates %s and makes each seat individually selectable",
    (id, preset) => {
      const data = buildFormatLayout(id, preset);
      const store = createSeatSelectionStore().getState();
      store.replaceInventory(data.showtimeId, data.layout.seats);
      expect(
        data.layout.seats.some((seat) => seat.accessibility.wheelchair),
      ).toBe(true);
      expect(
        data.layout.seats.some((seat) => seat.accessibility.companion),
      ).toBe(true);
      for (const seat of data.layout.seats) {
        expect(store.toggleSeat(seat.id, 1)).toBe("selected");
        expect(store.toggleSeat(seat.id, 1)).toBe("deselected");
      }
    },
  );
  it("rejects collisions, duplicate IDs and seats outside the room", () => {
    const { layout } = buildFormatLayout("standard", formatPresets.standard);
    const [first, second] = layout.seats;
    expect(() =>
      validateFormatLayout({
        ...layout,
        seats: [first, { ...first, id: second.id }],
      }),
    ).toThrow(/overlap/);
    expect(() =>
      validateFormatLayout({
        ...layout,
        seats: [first, { ...second, id: first.id }],
      }),
    ).toThrow(/duplicate ID/);
    expect(() =>
      validateFormatLayout({ ...layout, seats: [{ ...first, zMeters: -1 }] }),
    ).toThrow(/coordinates/);
    expect(() =>
      validateFormatLayout({ ...layout, seats: [{ ...first, xMeters: 0 }] }),
    ).toThrow(/aisle/);
  });
});
