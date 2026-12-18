"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { useStore } from "zustand";
import type { SeatMapData } from "@/features/booking/lib/seat-map-types";
import {
  createSeatSelectionStore,
  type SeatSelectionStore,
} from "@/features/booking/store/seat-selection-store";

const SeatSelectionContext = createContext<SeatSelectionStore | null>(null);

export function SeatSelectionProvider({
  initialData,
  children,
}: {
  initialData: SeatMapData;
  children: ReactNode;
}) {
  const [store] = useState(() => {
    const nextStore = createSeatSelectionStore();
    nextStore
      .getState()
      .replaceInventory(initialData.showtimeId, initialData.layout.seats);
    return nextStore;
  });
  return (
    <SeatSelectionContext.Provider value={store}>
      {children}
    </SeatSelectionContext.Provider>
  );
}

export function useSeatSelection<T>(
  selector: (state: ReturnType<SeatSelectionStore["getState"]>) => T,
) {
  const store = useContext(SeatSelectionContext);
  if (!store) {
    throw new Error("SeatSelectionProvider is missing from the booking tree.");
  }
  return useStore(store, selector);
}
