import { createStore } from "zustand/vanilla";
import type { SeatMapSeat } from "@/features/booking/lib/seat-map-types";

export type ToggleSeatResult =
  "selected" | "deselected" | "unavailable" | "limit" | "missing";

export type SeatSelectionState = {
  showtimeId: string | null;
  seatsById: Record<string, SeatMapSeat>;
  selectedSeatIds: string[];
  replaceInventory: (showtimeId: string, seats: SeatMapSeat[]) => void;
  reconcileInventory: (seats: SeatMapSeat[]) => void;
  toggleSeat: (seatId: string, maximum: number) => ToggleSeatResult;
  clearSelection: () => void;
  removeUnavailableSelections: () => void;
};

export function createSeatSelectionStore() {
  return createStore<SeatSelectionState>()((set, get) => ({
    showtimeId: null,
    seatsById: {},
    selectedSeatIds: [],
    replaceInventory: (showtimeId, seats) => {
      const sameShowtime = get().showtimeId === showtimeId;
      const seatsById = Object.fromEntries(
        seats.map((seat) => [seat.id, seat]),
      );
      set({
        showtimeId,
        seatsById,
        selectedSeatIds: sameShowtime
          ? get().selectedSeatIds.filter(
              (id) => seatsById[id]?.status === "AVAILABLE",
            )
          : [],
      });
    },
    reconcileInventory: (seats) => {
      const current = get();
      const updates = new Map(seats.map((seat) => [seat.id, seat]));
      const seatsById = { ...current.seatsById };
      for (const [id, seat] of updates) seatsById[id] = seat;
      set({
        seatsById,
        selectedSeatIds: current.selectedSeatIds.filter(
          (id) => seatsById[id]?.status === "AVAILABLE",
        ),
      });
    },
    toggleSeat: (seatId, maximum) => {
      const { seatsById, selectedSeatIds } = get();
      const seat = seatsById[seatId];
      if (!seat) return "missing";
      const selected = selectedSeatIds.includes(seatId);
      if (selected) {
        set({ selectedSeatIds: selectedSeatIds.filter((id) => id !== seatId) });
        return "deselected";
      }
      if (seat.status !== "AVAILABLE") return "unavailable";
      if (selectedSeatIds.length >= maximum) return "limit";
      set({ selectedSeatIds: [...selectedSeatIds, seatId] });
      return "selected";
    },
    clearSelection: () => set({ selectedSeatIds: [] }),
    removeUnavailableSelections: () => {
      const { seatsById, selectedSeatIds } = get();
      set({
        selectedSeatIds: selectedSeatIds.filter(
          (id) => seatsById[id]?.status === "AVAILABLE",
        ),
      });
    },
  }));
}

export type SeatSelectionStore = ReturnType<typeof createSeatSelectionStore>;
