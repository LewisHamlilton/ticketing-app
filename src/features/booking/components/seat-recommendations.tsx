"use client";

import { useMemo, useState } from "react";
import type {
  SeatMapData,
  SeatMapSeat,
} from "@/features/booking/lib/seat-map-types";
import {
  findSeatGroups,
  recommendationLabels,
  scoreSeats,
  type RecommendationMode,
} from "@/features/auditorium/lib/recommendations";

export function SeatRecommendations({
  data,
  seats,
  selected,
  quantity,
  onApply,
  mode,
  onModeChange,
}: {
  data: SeatMapData;
  seats: SeatMapSeat[];
  selected: string[];
  quantity: number;
  onApply: (seatIds: string[]) => void;
  mode: RecommendationMode;
  onModeChange: (mode: RecommendationMode) => void;
}) {
  const [aisle, setAisle] = useState(false);
  const [accessible, setAccessible] = useState(false);
  const [pending, setPending] = useState<string[] | null>(null);
  const recData = useMemo(
    () => ({ ...data, layout: { ...data.layout, seats } }),
    [data, seats],
  );
  const results = useMemo(
    () => scoreSeats(recData, mode, undefined, { aisle, accessible }),
    [recData, mode, aisle, accessible],
  );
  const groups = useMemo(
    () => findSeatGroups(recData, results, quantity),
    [recData, results, quantity],
  );
  const scores = useMemo(
    () =>
      Object.fromEntries(
        results.map((item) => [item.seat.id, item.metrics.score]),
      ),
    [results],
  );
  const apply = (ids: string[]) => {
    if (selected.length) setPending(ids);
    else onApply(ids);
  };
  return (
    <section
      className="my-5 rounded-xl border border-white/10 bg-[#171516] p-4"
      aria-label="Seat recommendations"
    >
      <div className="flex flex-wrap items-end gap-3">
        <label className="grid gap-1 text-xs text-white/65">
          Recommendation mode
          <select
            aria-label="Recommendation mode"
            className="rounded bg-neutral-800 p-2 text-sm"
            value={mode}
            onChange={(event) =>
              onModeChange(event.target.value as RecommendationMode)
            }
          >
            {Object.entries(recommendationLabels).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={aisle}
            onChange={(event) => setAisle(event.target.checked)}
          />
          Aisle
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={accessible}
            onChange={(event) => setAccessible(event.target.checked)}
          />
          Accessible
        </label>
        <button
          className="rounded-lg bg-[#ba2535] px-4 py-2.5 text-sm font-semibold"
          onClick={() =>
            groups.groups[0] &&
            apply(groups.groups[0].seats.map((seat) => seat.id))
          }
        >
          Find Best Seats · {quantity}
        </button>
      </div>
      <p className="mt-3 text-xs text-white/55">
        Heatmap and scores rank geometry estimates from 0 to 100.{" "}
        {results.length} available seats · {groups.groups.length} adjacent group
        options.
      </p>
      {groups.groups.length ? (
        <ol className="mt-2 flex flex-wrap gap-2">
          {groups.groups.map((group, index) => (
            <li key={group.seats[0].id}>
              <button
                className="rounded border border-white/15 px-3 py-2 text-left text-xs hover:bg-white/5"
                onClick={() => apply(group.seats.map((seat) => seat.id))}
              >
                <strong>
                  {index === 0 ? "Best group" : "Alternative"} · {group.score}
                  /100
                </strong>
                <span className="block">
                  {group.seats.map((seat) => seat.code).join(" · ")}
                </span>
                <span className="block text-white/60">
                  {group.explanation[0]}
                </span>
              </button>
            </li>
          ))}
        </ol>
      ) : (
        <p role="status" className="mt-3 text-sm">
          No adjacent group of {quantity} available seats. Change ticket
          quantity or choose seats individually.
        </p>
      )}
      {results[0] && (
        <p className="mt-3 text-xs text-white/60">
          Top seat {results[0].seat.code} · {results[0].metrics.score}/100 ·{" "}
          {results[0].metrics.explanation.join(" · ")}
        </p>
      )}
      {pending && (
        <div
          role="alertdialog"
          aria-label="Replace seat selection"
          className="mt-3 flex flex-wrap items-center gap-3 rounded-lg border border-amber-200/30 p-3 text-sm"
        >
          <p>
            Replace your current {selected.length} selected seats with{" "}
            {pending.length} recommended seats?
          </p>
          <button
            className="rounded bg-[#ba2535] px-3 py-2"
            onClick={() => {
              onApply(pending);
              setPending(null);
            }}
          >
            Replace selection
          </button>
          <button
            className="rounded border border-white/20 px-3 py-2"
            onClick={() => setPending(null)}
          >
            Keep current seats
          </button>
        </div>
      )}
      <div
        className="mt-3 flex flex-wrap gap-3 text-[11px] text-white/60"
        aria-label="Recommendation heatmap legend"
      >
        <span>
          Lower match{" "}
          <span className="inline-block size-3 bg-[hsl(220_78%_48%)]" />
        </span>
        <span>
          Higher match{" "}
          <span className="inline-block size-3 bg-[hsl(40_78%_48%)]" />
        </span>
      </div>
      <span
        className="sr-only"
        data-recommendation-scores={JSON.stringify(scores)}
      >
        Recommendation scores
      </span>
    </section>
  );
}
