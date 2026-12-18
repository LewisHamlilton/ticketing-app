"use client";

import { useCallback, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import type {
  SeatMapData,
  SeatMapSeat,
} from "@/features/booking/lib/seat-map-types";
import {
  SeatSelectionProvider,
  useSeatSelection,
} from "@/features/booking/store/seat-selection-context";
import { SeatMapCanvas } from "@/features/booking/components/seat-map-canvas";

import {
  buildFormatLayout,
  formatPresets,
  type FormatPreset,
} from "../lib/format-presets";

const Engine = dynamic(
  () => import("./auditorium-3d").then((mod) => mod.Auditorium3D),
  {
    ssr: false,
    loading: () => <p role="status">Loading 3D auditorium…</p>,
  },
);

function fixture(count: number): SeatMapData {
  const columns = count === 100 ? 10 : 20;
  const width = columns + 5;
  const rows = Array.from({ length: Math.ceil(count / columns) }, (_, i) => ({
    id: `row-${i}`,
    label: String.fromCharCode(65 + i),
    sortOrder: i,
    elevationMeters: 0.2 * i,
  }));
  const seats = Array.from({ length: count }, (_, i): SeatMapSeat => {
    const row = rows[Math.floor(i / columns)];
    const column = i % columns;
    return {
      id: `lab-${i}`,
      rowId: row.id,
      rowLabel: row.label,
      rowOrder: row.sortOrder,
      code: `${row.label}${column + 1}`,
      seatNumber: column + 1,
      xMeters: column - columns / 2 + (column < columns / 2 ? -0.65 : 1.65),
      yMeters: row.elevationMeters,
      zMeters: 4 + row.sortOrder * 1.15,
      status:
        i % 19 === 0
          ? "BOOKED"
          : i % 17 === 0
            ? "HELD"
            : i % 23 === 0
              ? "DISABLED"
              : "AVAILABLE",
      priceMinor: "1200",
      category:
        row.sortOrder % 5 === 4
          ? {
              id: "premium",
              name: "Premium recliner",
              colorHex: "#b87986",
              isAccessible: false,
            }
          : {
              id: "classic",
              name: "Classic",
              colorHex: "#7c87a6",
              isAccessible: i === 1,
            },
      accessibility: {
        wheelchair: i === 1,
        transfer: false,
        companion: false,
        extraLegroom: false,
        notes: null,
      },
    };
  });
  const depth = rows.length * 1.15 + 5;
  return {
    showtimeId: `lab-${count}`,
    startsAt: "2026-01-01T00:00:00Z",
    title: "Development fixture",
    cinemaName: "Lab",
    auditoriumName: "Test auditorium",
    currency: "SGD",
    layout: {
      widthMeters: width,
      depthMeters: depth,
      heightMeters: 8,
      rows,
      seats,
      screen: {
        geometry:
          count === 100 ? "FLAT" : count === 300 ? "CURVED" : "PANORAMIC",
        widthMeters: width * 0.75,
        heightMeters: 4,
        centerXMeters: 0,
        centerYMeters: 3,
        centerZMeters: 1,
        arcDegrees: count === 500 ? 85 : 45,
      },
      aisles: [
        {
          id: "center",
          label: "Center aisle",
          widthMeters: 1.25,
          isStepFree: false,
          points: [
            { xMeters: 0, zMeters: 3 },
            { xMeters: 0, zMeters: depth - 1 },
          ],
        },
      ],
    },
  };
}

function LabScene({
  data,
  preset,
}: {
  data: SeatMapData;
  preset?: FormatPreset;
}) {
  const [view, setView] = useState(true);
  const [metrics, setMetrics] = useState("");
  const selected = useSeatSelection((state) => state.selectedSeatIds);
  const toggle = useSeatSelection((state) => state.toggleSeat);
  const report = useCallback(
    (calls: number, triangles: number) =>
      setMetrics(`${calls} draw calls · ${triangles} triangles`),
    [],
  );
  const select = (seat: SeatMapSeat) => {
    toggle(seat.id, 8);
  };
  return (
    <>
      <button className="ml-3 underline" onClick={() => setView(!view)}>
        {view ? "Show 2D" : "Show 3D"}
      </button>
      <p className="my-2" data-testid="engine-metrics">
        {metrics}
      </p>
      <p role="status" className="mb-2">
        {selected.length} selected
      </p>
      {view ? (
        <Engine
          data={data}
          appearance={preset?.appearance}
          cameraBounds={preset?.camera}
          seats={data.layout.seats}
          selected={selected}
          onSeatToggle={select}
          onFallback={() => setView(false)}
          onMetrics={report}
        />
      ) : (
        <SeatMapCanvas
          data={data}
          seats={data.layout.seats}
          selectedSeatIds={selected}
          zoom={1}
          onSeatToggle={select}
        />
      )}
    </>
  );
}

export function AuditoriumLab() {
  const [count, setCount] = useState(100);
  const data = useMemo(() => fixture(count), [count]);
  return (
    <>
      <label>
        Seat count{" "}
        <select
          className="bg-neutral-800 p-2"
          value={count}
          onChange={(event) => setCount(Number(event.target.value))}
        >
          {[100, 300, 500].map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
      </label>
      <SeatSelectionProvider key={count} initialData={data}>
        <LabScene data={data} />
      </SeatSelectionProvider>
    </>
  );
}

export function AuditoriumGallery({
  initialPreset = "standard",
}: { initialPreset?: string } = {}) {
  const [id, setId] = useState(initialPreset);
  const preset = formatPresets[id];
  const result = useMemo(() => {
    try {
      return { data: buildFormatLayout(id, preset) };
    } catch (error) {
      return {
        error: error instanceof Error ? error.message : "Invalid layout.",
      };
    }
  }, [id, preset]);
  return (
    <>
      <label>
        Auditorium preset{" "}
        <select
          className="bg-neutral-800 p-2"
          value={id}
          onChange={(event) => setId(event.target.value)}
        >
          {Object.entries(formatPresets).map(([key, format]) => (
            <option key={key} value={key}>
              {format.name}
            </option>
          ))}
        </select>
      </label>
      <p className="my-3 text-sm text-white/75">
        {preset.technology}
        {result.data &&
          ` · ${result.data.layout.seats.length} seats · ${preset.geometry.width} × ${preset.geometry.depth} m`}
      </p>
      {result.data ? (
        <SeatSelectionProvider key={id} initialData={result.data}>
          <LabScene data={result.data} preset={preset} />
        </SeatSelectionProvider>
      ) : (
        <p role="alert">{result.error}</p>
      )}
    </>
  );
}
