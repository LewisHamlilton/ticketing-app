"use client";

import { useMemo } from "react";
import type {
  SeatMapData,
  SeatMapSeat,
} from "@/features/booking/lib/seat-map-types";

function formatMoney(minor: string, currency: string) {
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(Number(BigInt(minor)) / 100);
}

function safeColor(value: string | null) {
  return value && /^#[0-9a-fA-F]{6}$/.test(value) ? value : "#9299aa";
}

function seatDescription(seat: SeatMapSeat, currency: string) {
  const features = [
    seat.accessibility.wheelchair ? "wheelchair accessible" : null,
    seat.accessibility.transfer ? "transfer seat" : null,
    seat.accessibility.companion ? "companion seat" : null,
    seat.accessibility.extraLegroom ? "extra legroom" : null,
  ].filter(Boolean);
  return [
    `Seat ${seat.code}`,
    seat.category.name,
    seat.status.toLowerCase(),
    seat.status === "AVAILABLE" ? formatMoney(seat.priceMinor, currency) : null,
    ...features,
    seat.accessibility.notes,
  ]
    .filter(Boolean)
    .join(", ");
}

export function SeatMapCanvas({
  data,
  seats,
  selectedSeatIds,
  zoom,
  onSeatToggle,
  recommendationScores,
}: {
  data: SeatMapData;
  seats: SeatMapSeat[];
  selectedSeatIds: string[];
  zoom: number;
  onSeatToggle: (seat: SeatMapSeat) => void;
  recommendationScores?: Record<string, number>;
}) {
  const selected = useMemo(() => new Set(selectedSeatIds), [selectedSeatIds]);
  const rows = useMemo(() => {
    const groups = new Map<
      string,
      { label: string; zTotal: number; count: number }
    >();
    for (const seat of seats) {
      const row = groups.get(seat.rowId) ?? {
        label: seat.rowLabel,
        zTotal: 0,
        count: 0,
      };
      row.zTotal += seat.zMeters;
      row.count += 1;
      groups.set(seat.rowId, row);
    }
    return [...groups.entries()].map(([id, row]) => ({
      id,
      label: row.label,
      z: row.zTotal / row.count,
    }));
  }, [seats]);

  return (
    <div
      className="max-w-full overflow-auto rounded-xl border border-white/10 bg-[#100f10] p-3"
      tabIndex={0}
      aria-label="Seat map. Scroll horizontally and vertically to pan."
    >
      <div
        className="relative mx-auto"
        style={{
          width: `${Math.max(620, 620 * zoom)}px`,
          aspectRatio: `${data.layout.widthMeters} / ${data.layout.depthMeters}`,
        }}
        aria-label={`${data.auditoriumName} seat layout`}
      >
        <div
          className="absolute top-0 left-1/2 z-10 flex h-7 -translate-x-1/2 items-center justify-center border-t-2 border-white/35 bg-gradient-to-b from-white/[.08] to-transparent text-[9px] font-semibold tracking-[.2em] text-white/65 uppercase"
          style={{
            width: `${Math.min(92, (data.layout.screen.widthMeters / data.layout.widthMeters) * 100)}%`,
            borderRadius:
              data.layout.screen.geometry === "FLAT"
                ? "0 0 8px 8px"
                : "50% 50% 8px 8px",
          }}
          aria-label={`Screen, ${data.layout.screen.geometry.toLowerCase()}, ${data.layout.screen.widthMeters} meters wide`}
          title={`${data.layout.screen.geometry.toLowerCase()} screen · ${data.layout.screen.widthMeters} m wide × ${data.layout.screen.heightMeters} m high`}
        >
          Screen · {data.layout.screen.geometry.toLowerCase()}
        </div>
        <svg
          className="pointer-events-none absolute inset-0 size-full"
          viewBox={`0 0 ${data.layout.widthMeters} ${data.layout.depthMeters}`}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {data.layout.aisles.map((aisle) => (
            <polyline
              key={aisle.id}
              points={aisle.points
                .map(
                  (point) =>
                    `${point.xMeters + data.layout.widthMeters / 2},${point.zMeters}`,
                )
                .join(" ")}
              fill="none"
              stroke="rgba(255,255,255,.10)"
              strokeWidth={aisle.widthMeters}
              strokeLinecap="round"
              strokeDasharray=".18 .12"
            />
          ))}
        </svg>
        {rows.map((row) => (
          <span
            key={row.id}
            aria-hidden="true"
            className="absolute left-1.5 -translate-y-1/2 text-[10px] font-semibold text-white/45"
            style={{ top: `${(row.z / data.layout.depthMeters) * 100}%` }}
          >
            {row.label}
          </span>
        ))}
        {seats.map((seat) => {
          const isSelected = selected.has(seat.id);
          const isAvailable = seat.status === "AVAILABLE";
          const score = recommendationScores?.[seat.id];
          const background = isSelected
            ? "#ed3b43"
            : score !== undefined
              ? `hsl(${Math.round(220 - score * 1.8)} 78% 48%)`
              : isAvailable
                ? safeColor(seat.category.colorHex)
                : seat.status === "HELD"
                  ? "#b68530"
                  : seat.status === "BOOKED"
                    ? "#55545a"
                    : "#29282d";
          return (
            <button
              key={seat.id}
              type="button"
              aria-label={seatDescription(seat, data.currency)}
              aria-pressed={isSelected}
              disabled={!isAvailable && !isSelected}
              onClick={() => onSeatToggle(seat)}
              className={`absolute z-10 flex size-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-t-[11px] rounded-b-[7px] border text-[9px] font-semibold text-white shadow-sm transition focus-visible:z-20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-80 ${isSelected ? "border-white" : "border-black/30"} ${seat.accessibility.wheelchair || seat.category.isAccessible ? "ring-1 ring-white/60" : ""}`}
              style={{
                left: `${((seat.xMeters + data.layout.widthMeters / 2) / data.layout.widthMeters) * 100}%`,
                top: `${(seat.zMeters / data.layout.depthMeters) * 100}%`,
                backgroundColor: background,
              }}
              title={seatDescription(seat, data.currency)}
            >
              {seat.seatNumber}
            </button>
          );
        })}
      </div>
    </div>
  );
}
