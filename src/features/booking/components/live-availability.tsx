"use client";

import { useAuth } from "@clerk/nextjs";
import { useEffect } from "react";
import { io } from "socket.io-client";
import type { SeatMapData } from "@/features/booking/lib/seat-map-types";
import { useSeatSelection } from "@/features/booking/store/seat-selection-context";

export function LiveAvailability({ showtimeId }: { showtimeId: string }) {
  const { getToken } = useAuth();
  const reconcileInventory = useSeatSelection(
    (state) => state.reconcileInventory,
  );

  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_REALTIME_URL;
    if (!url) return;
    let disposed = false;
    let socket: ReturnType<typeof io> | undefined;
    const reconcile = async () => {
      const response = await fetch(
        `/api/showtimes/${encodeURIComponent(showtimeId)}/seats`,
        { cache: "no-store" },
      );
      if (!response.ok || disposed) return;
      const data = (await response.json()) as SeatMapData;
      reconcileInventory(data.layout.seats);
    };
    void getToken()
      .then((token) => {
        if (!token || disposed) return;
        socket = io(url, {
          auth: { token },
          reconnection: true,
          timeout: 8000,
        });
        socket.on("connect", () => {
          socket?.emit(
            "showtime:join",
            showtimeId,
            (result: { ok: boolean }) => {
              if (result?.ok) void reconcile();
            },
          );
        });
        socket.on("availability:changed", (event: { showtimeId?: string }) => {
          if (event.showtimeId === showtimeId) void reconcile();
        });
      })
      .catch(() => undefined);
    return () => {
      disposed = true;
      socket?.disconnect();
    };
  }, [getToken, reconcileInventory, showtimeId]);

  return null;
}
