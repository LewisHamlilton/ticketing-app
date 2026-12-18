"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  Accessibility,
  CheckCircle2,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { SeatMapData } from "@/features/booking/lib/seat-map-types";
import type { SeatMapSeat } from "@/features/booking/lib/seat-map-types";
import {
  SeatSelectionProvider,
  useSeatSelection,
} from "@/features/booking/store/seat-selection-context";
import { SeatMapCanvas } from "@/features/booking/components/seat-map-canvas";
import { SeatRecommendations } from "@/features/booking/components/seat-recommendations";
import { LiveAvailability } from "@/features/booking/components/live-availability";
import {
  scoreSeats,
  type RecommendationMode,
} from "@/features/auditorium/lib/recommendations";

const Auditorium3D = dynamic(
  () =>
    import("@/features/auditorium/components/auditorium-3d").then(
      (module) => module.Auditorium3D,
    ),
  { ssr: false, loading: () => <p role="status">Loading 3D auditorium…</p> },
);

function money(amountMinor: bigint, currency: string) {
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(Number(amountMinor) / 100);
}

function SeatBookingContent({ data }: { data: SeatMapData }) {
  const [hold, setHold] = useState<{
    id: string;
    expiresAt: string;
    seatIds: string[];
  } | null>(null);
  const [holdSeconds, setHoldSeconds] = useState(0);
  const [holdBusy, setHoldBusy] = useState(false);
  const router = useRouter();
  const [ticketLimit, setTicketLimit] = useState(2);
  const [zoom, setZoom] = useState(1);
  const [activeView, setActiveView] = useState<"2d" | "3d">("2d");
  const [initialPreviewSeatId, setInitialPreviewSeatId] = useState<string>();
  const [recommendationMode, setRecommendationMode] =
    useState<RecommendationMode>("overall");
  const [validationMessage, setValidationMessage] = useState("");
  const [validationState, setValidationState] = useState<
    "idle" | "success" | "error"
  >("idle");
  const [isChecking, setIsChecking] = useState(false);
  const selectedSeatIds = useSeatSelection((state) => state.selectedSeatIds);
  const seatsById = useSeatSelection((state) => state.seatsById);
  const toggleSeat = useSeatSelection((state) => state.toggleSeat);
  const clearSelection = useSeatSelection((state) => state.clearSelection);
  const reconcileInventory = useSeatSelection(
    (state) => state.reconcileInventory,
  );

  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) return;
    void fetch(`/api/showtimes/${encodeURIComponent(data.showtimeId)}/holds`, {
      cache: "no-store",
    })
      .then(async (response) =>
        response.ok
          ? (response.json() as Promise<{ hold: typeof hold }>)
          : null,
      )
      .then((result) => {
        if (result?.hold) {
          setHold(result.hold);
          clearSelection();
        }
      })
      .catch(() => undefined);
  }, [clearSelection, data.showtimeId]);

  useEffect(() => {
    if (!hold) return;
    const update = () =>
      setHoldSeconds(
        Math.max(
          0,
          Math.ceil((new Date(hold.expiresAt).getTime() - Date.now()) / 1000),
        ),
      );
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [hold]);

  const seats = useMemo(
    () =>
      Object.values(seatsById).sort(
        (a, b) => a.rowOrder - b.rowOrder || a.seatNumber - b.seatNumber,
      ),
    [seatsById],
  );
  const selectedSeats = selectedSeatIds.flatMap((id) => {
    const seat = seatsById[id];
    return seat ? [seat] : [];
  });
  const heldSeats = (hold?.seatIds ?? []).flatMap((id) => {
    const seat = seatsById[id];
    return seat ? [seat] : [];
  });
  const displaySeats = hold ? heldSeats : selectedSeats;
  const subtotalMinor = displaySeats.reduce(
    (total, seat) => total + BigInt(seat.priceMinor),
    0n,
  );

  async function createHold() {
    if (!selectedSeatIds.length || holdBusy) return;
    setHoldBusy(true);
    setValidationMessage("");
    setValidationState("idle");
    try {
      const response = await fetch(
        `/api/showtimes/${encodeURIComponent(data.showtimeId)}/holds`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            seatIds: selectedSeatIds,
            idempotencyKey: crypto.randomUUID(),
          }),
        },
      );
      const result = (await response.json()) as {
        hold?: { id: string; expiresAt: string; seatIds: string[] };
        error?: string;
        unavailableSeatIds?: string[];
        realtime?: boolean;
      };
      if (!response.ok || !result.hold)
        throw new Error(result.error ?? "Seat hold could not be acquired.");
      setHold(result.hold);
      clearSelection();
      setValidationState("success");
      setValidationMessage(
        result.realtime === false
          ? "Seats are held in PostgreSQL. Live updates are temporarily unavailable."
          : "Seats are held for checkout.",
      );
      const latest = await fetch(
        `/api/showtimes/${encodeURIComponent(data.showtimeId)}/seats`,
        { cache: "no-store" },
      );
      if (latest.ok)
        reconcileInventory(((await latest.json()) as SeatMapData).layout.seats);
    } catch (error) {
      setValidationState("error");
      setValidationMessage(
        error instanceof Error
          ? error.message
          : "Could not reserve those seats.",
      );
    } finally {
      setHoldBusy(false);
    }
  }

  async function releaseHold() {
    if (!hold) return;
    setHoldBusy(true);
    try {
      const response = await fetch(
        `/api/seat-holds/${encodeURIComponent(hold.id)}`,
        { method: "DELETE" },
      );
      const result = (await response.json()) as { error?: string };
      if (!response.ok)
        throw new Error(result.error ?? "Could not release hold.");
      setHold(null);
      const latest = await fetch(
        `/api/showtimes/${encodeURIComponent(data.showtimeId)}/seats`,
        { cache: "no-store" },
      );
      if (latest.ok)
        reconcileInventory(((await latest.json()) as SeatMapData).layout.seats);
      setValidationMessage("Seat hold released.");
      setValidationState("success");
    } catch (error) {
      setValidationState("error");
      setValidationMessage(
        error instanceof Error ? error.message : "Could not release hold.",
      );
    } finally {
      setHoldBusy(false);
    }
  }

  function prepareCheckout() {
    if (!hold || holdBusy) return;
    router.push(`/checkout?holdId=${encodeURIComponent(hold.id)}`);
  }
  const recommendations = useMemo(
    () =>
      scoreSeats(
        { ...data, layout: { ...data.layout, seats } },
        recommendationMode,
      ),
    [data, seats, recommendationMode],
  );
  const recommendationScores = useMemo(
    () =>
      Object.fromEntries(
        recommendations.map((item) => [item.seat.id, item.metrics.score]),
      ),
    [recommendations],
  );

  function applyRecommendedSeats(ids: string[]) {
    clearSelection();
    ids.forEach((id) => toggleSeat(id, ids.length));
    setValidationMessage("");
    setValidationState("idle");
  }

  function selectSeat(seat: SeatMapSeat) {
    const result = toggleSeat(seat.id, ticketLimit);
    if (result === "limit") {
      setValidationState("error");
      setValidationMessage(
        `Choose no more than ${ticketLimit} ${ticketLimit === 1 ? "seat" : "seats"}. Increase the ticket quantity to select more.`,
      );
    } else if (result === "unavailable" || result === "missing") {
      setValidationState("error");
      setValidationMessage(
        "That seat is unavailable. Refresh availability and choose another seat.",
      );
    } else {
      setValidationState("idle");
      setValidationMessage("");
    }
  }

  async function checkAvailability() {
    if (!selectedSeatIds.length) return;
    setIsChecking(true);
    setValidationState("idle");
    setValidationMessage("");
    try {
      const response = await fetch(
        `/api/showtimes/${encodeURIComponent(data.showtimeId)}/seats`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ seatIds: selectedSeatIds }),
          cache: "no-store",
        },
      );
      const result = (await response.json()) as {
        valid?: boolean;
        message?: string;
        error?: string;
      };
      const latest = await fetch(
        `/api/showtimes/${encodeURIComponent(data.showtimeId)}/seats`,
        {
          cache: "no-store",
        },
      );
      if (latest.ok) {
        const current = (await latest.json()) as SeatMapData;
        reconcileInventory(current.layout.seats);
      }
      const okay = response.ok && result.valid;
      setValidationState(okay ? "success" : "error");
      setValidationMessage(
        result.message ??
          result.error ??
          "Availability could not be confirmed.",
      );
    } catch {
      setValidationState("error");
      setValidationMessage(
        "Could not reach CineView to check availability. Try again.",
      );
    } finally {
      setIsChecking(false);
    }
  }

  return (
    <section aria-labelledby="seat-selection-title" className="mt-8">
      {process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ? (
        <LiveAvailability showtimeId={data.showtimeId} />
      ) : null}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-semibold tracking-[.2em] text-[#f36c71] uppercase">
            Choose your seats
          </p>
          <h2 id="seat-selection-title" className="mt-1 text-2xl font-semibold">
            Select seats
          </h2>
          <p className="mt-2 text-sm text-white/50">
            {data.auditoriumName} · {data.cinemaName}
          </p>
        </div>
        <label className="grid gap-1 text-xs text-white/60">
          Tickets
          <select
            aria-label="Ticket quantity"
            value={ticketLimit}
            onChange={(event) => {
              const next = Number(event.target.value);
              if (selectedSeatIds.length > next) {
                setValidationState("error");
                setValidationMessage(
                  "Remove selected seats before lowering the ticket quantity.",
                );
                return;
              }
              setTicketLimit(next);
              setValidationState("idle");
              setValidationMessage("");
            }}
            className="h-10 min-w-28 rounded-lg border border-white/10 bg-[#171516] px-3 text-sm text-white"
          >
            {Array.from({ length: 8 }, (_, index) => index + 1).map(
              (quantity) => (
                <option key={quantity} value={quantity}>
                  {quantity} {quantity === 1 ? "ticket" : "tickets"}
                </option>
              ),
            )}
          </select>
        </label>
      </div>

      <div
        className="mt-5 flex flex-wrap gap-2 border-b border-white/10"
        role="tablist"
        aria-label="Seat map view"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeView === "2d"}
          onClick={() => setActiveView("2d")}
          className={`rounded-t-lg px-4 py-2.5 text-sm ${activeView === "2d" ? "border-b-2 border-[#ed3b43] text-white" : "text-white/50 hover:text-white"}`}
        >
          2D seat map
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeView === "3d"}
          onClick={() => {
            setInitialPreviewSeatId(undefined);
            setActiveView("3d");
          }}
          className={`rounded-t-lg px-4 py-2.5 text-sm ${activeView === "3d" ? "border-b-2 border-[#ed3b43] text-white" : "text-white/50 hover:text-white"}`}
        >
          3D view
        </button>
      </div>

      <SeatRecommendations
        data={data}
        seats={seats}
        selected={selectedSeatIds}
        quantity={ticketLimit}
        onApply={applyRecommendedSeats}
        mode={recommendationMode}
        onModeChange={setRecommendationMode}
      />

      {activeView === "2d" ? (
        <>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-white/45">
              Use the zoom controls or scroll the map to pan on smaller screens.
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="grid size-9 place-items-center rounded-lg border border-white/10 text-white/75 hover:bg-white/5"
                aria-label="Zoom out"
                onClick={() =>
                  setZoom((value) =>
                    Math.max(0.75, Number((value - 0.25).toFixed(2))),
                  )
                }
              >
                <ZoomOut aria-hidden="true" className="size-4" />
              </button>
              <label className="sr-only" htmlFor="seat-map-zoom">
                Seat map zoom
              </label>
              <input
                id="seat-map-zoom"
                aria-label="Seat map zoom"
                type="range"
                min="0.75"
                max="1.75"
                step="0.25"
                value={zoom}
                onChange={(event) => setZoom(Number(event.target.value))}
              />
              <button
                type="button"
                className="grid size-9 place-items-center rounded-lg border border-white/10 text-white/75 hover:bg-white/5"
                aria-label="Zoom in"
                onClick={() =>
                  setZoom((value) =>
                    Math.min(1.75, Number((value + 0.25).toFixed(2))),
                  )
                }
              >
                <ZoomIn aria-hidden="true" className="size-4" />
              </button>
              <button
                type="button"
                className="grid size-9 place-items-center rounded-lg border border-white/10 text-white/75 hover:bg-white/5"
                aria-label="Reset seat map zoom"
                onClick={() => setZoom(1)}
              >
                <RotateCcw aria-hidden="true" className="size-4" />
              </button>
            </div>
          </div>
          <SeatMapCanvas
            data={data}
            seats={seats}
            selectedSeatIds={selectedSeatIds}
            zoom={zoom}
            onSeatToggle={selectSeat}
            recommendationScores={recommendationScores}
          />
          {selectedSeats.length > 0 && (
            <button
              type="button"
              className="mt-3 rounded-lg border border-white/25 px-3 py-2 text-sm"
              onClick={() => {
                setInitialPreviewSeatId(
                  selectedSeats[selectedSeats.length - 1].id,
                );
                setActiveView("3d");
              }}
            >
              View from this seat
            </button>
          )}
          <ul className="sr-only" aria-label="Auditorium aisle details">
            {data.layout.aisles.map((aisle) => (
              <li key={aisle.id}>
                {aisle.label},{" "}
                {aisle.isStepFree ? "step-free" : "steps required"}
              </li>
            ))}
          </ul>
        </>
      ) : (
        <div role="tabpanel" className="mt-4">
          <Auditorium3D
            data={data}
            seats={seats}
            selected={selectedSeatIds}
            initialPreviewSeatId={initialPreviewSeatId}
            recommendationScores={recommendationScores}
            onSeatToggle={selectSeat}
            onFallback={() => setActiveView("2d")}
          />
        </div>
      )}

      <div
        className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-[11px] text-white/55"
        aria-label="Seat status legend"
      >
        <span className="inline-flex items-center gap-2">
          <span className="size-3 rounded-full bg-[#9299aa]" />
          Available
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="size-3 rounded-full bg-[#ed3b43]" />
          Selected
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="size-3 rounded-full bg-[#55545a]" />
          Booked
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="size-3 rounded-full bg-[#b68530]" />
          Temporarily held
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="size-3 rounded-full border border-white/30 bg-[#29282d]" />
          Disabled
        </span>
        <span className="inline-flex items-center gap-2">
          <Accessibility aria-hidden="true" className="size-4" />
          Accessible seat
        </span>
        {[
          ...new Map(
            seats
              .filter((seat) => seat.status === "AVAILABLE")
              .map((seat) => [seat.category.id, seat.category]),
          ).values(),
        ].map((category) => (
          <span key={category.id} className="inline-flex items-center gap-2">
            <span
              className="size-3 rounded-full"
              style={{ backgroundColor: category.colorHex ?? "#9299aa" }}
            />
            {category.name} ·{" "}
            {money(
              BigInt(
                seats.find(
                  (seat) =>
                    seat.category.id === category.id &&
                    seat.status === "AVAILABLE",
                )?.priceMinor ?? "0",
              ),
              data.currency,
            )}
          </span>
        ))}
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section
          aria-labelledby="selected-seats-title"
          className="rounded-2xl border border-white/[.08] bg-[#171516] p-5"
        >
          <div className="flex items-center justify-between gap-3">
            <h3 id="selected-seats-title" className="font-semibold">
              Selected seats{" "}
              <span className="text-white/45">({displaySeats.length})</span>
            </h3>
            {!hold && selectedSeats.length > 0 && (
              <button
                type="button"
                onClick={clearSelection}
                className="text-xs text-white/50 underline underline-offset-4 hover:text-white"
              >
                Clear seats
              </button>
            )}
          </div>
          {displaySeats.length ? (
            <ul className="mt-4 divide-y divide-white/[.07]">
              {displaySeats.map((seat) => (
                <li
                  key={seat.id}
                  className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
                >
                  <span className="text-sm">
                    Row {seat.rowLabel} · Seat {seat.seatNumber}{" "}
                    <span className="text-xs text-white/40">
                      {seat.category.name}
                    </span>
                  </span>
                  <span className="flex items-center gap-3 text-sm">
                    {money(BigInt(seat.priceMinor), data.currency)}
                    {!hold && (
                      <button
                        type="button"
                        className="text-xs text-white/45 underline hover:text-white"
                        onClick={() => toggleSeat(seat.id, ticketLimit)}
                      >
                        Remove
                      </button>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-white/45">
              Choose available seats from the map to see them here.
            </p>
          )}
        </section>

        <aside
          aria-label="Price breakdown"
          className="rounded-2xl border border-white/[.08] bg-[#171516] p-5"
        >
          <h3 className="font-semibold">Price breakdown</h3>
          <div className="mt-4 flex justify-between text-sm text-white/60">
            <span>Tickets</span>
            <span>{displaySeats.length}</span>
          </div>
          <div className="mt-2 flex justify-between text-sm text-white/60">
            <span>Seat subtotal</span>
            <span>{money(subtotalMinor, data.currency)}</span>
          </div>
          <p className="mt-3 text-[11px] leading-5 text-white/40">
            Subtotal reflects the server-provided ticket prices. Any applicable
            taxes or fees are calculated at checkout.
          </p>
          <div className="mt-4 flex justify-between border-t border-white/10 pt-4 font-semibold">
            <span>Subtotal</span>
            <span>{money(subtotalMinor, data.currency)}</span>
          </div>
          {hold ? (
            <div className="mt-5 space-y-3 rounded-xl border border-amber-300/25 bg-amber-300/[.06] p-4">
              <p className="text-sm font-semibold text-amber-100">
                Seat hold active · {Math.floor(holdSeconds / 60)}:
                {String(holdSeconds % 60).padStart(2, "0")}
              </p>
              <p className="text-xs leading-5 text-white/55">
                The server controls this hold. It remains active across
                refreshes and expires automatically.
              </p>
              <button
                type="button"
                disabled={holdBusy || holdSeconds === 0}
                onClick={prepareCheckout}
                className="flex h-11 w-full items-center justify-center rounded-full bg-[#ed3b43] px-4 text-sm font-semibold text-white transition hover:bg-[#ff5158] disabled:opacity-45"
              >
                {holdBusy ? "Working…" : "Continue to checkout"}
              </button>
              <button
                type="button"
                disabled={holdBusy}
                onClick={releaseHold}
                className="w-full rounded-full border border-white/15 px-4 py-2 text-sm text-white/75 hover:bg-white/5 disabled:opacity-45"
              >
                Release seats
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={!selectedSeats.length || isChecking}
              onClick={createHold}
              className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#ed3b43] px-4 text-sm font-semibold text-white transition hover:bg-[#ff5158] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {validationState === "success" && (
                <CheckCircle2 aria-hidden="true" className="size-4" />
              )}
              {holdBusy ? "Reserving seats…" : "Hold seats for checkout"}
            </button>
          )}
          {!hold && (
            <button
              type="button"
              disabled={!selectedSeats.length || isChecking || holdBusy}
              onClick={checkAvailability}
              className="mt-3 w-full rounded-full border border-white/15 px-4 py-2 text-sm text-white/70 hover:bg-white/5 disabled:opacity-45"
            >
              {isChecking ? "Checking seats…" : "Recheck availability"}
            </button>
          )}
          {validationMessage && (
            <p
              role={validationState === "error" ? "alert" : "status"}
              className={`mt-3 text-xs leading-5 ${validationState === "success" ? "text-emerald-300" : "text-amber-200"}`}
            >
              {validationMessage}
            </p>
          )}
          <p className="mt-3 text-[11px] leading-5 text-white/40">
            Seat selection alone does not reserve seats. An authenticated server
            hold is required before a booking can be prepared.
          </p>
        </aside>
      </div>
    </section>
  );
}

export function SeatBookingExperience({ data }: { data: SeatMapData }) {
  return (
    <SeatSelectionProvider key={data.showtimeId} initialData={data}>
      <SeatBookingContent data={data} />
    </SeatSelectionProvider>
  );
}
