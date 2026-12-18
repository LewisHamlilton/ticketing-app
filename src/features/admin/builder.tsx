"use client";
import { useState } from "react";
import dynamic from "next/dynamic";
import { Undo2, Redo2, Armchair, Box, Grid2X2 } from "lucide-react";
import { manage } from "@/app/admin/actions";
import { formatPresets } from "@/features/auditorium/lib/format-presets";
import {
  schema,
  preset,
  materialize,
  validate,
  generate,
  doors,
  type Category,
  type Plan,
} from "./plan";
const Viewer = dynamic(
  () =>
    import("@/features/auditorium/components/auditorium-3d").then(
      (m) => m.Auditorium3D,
    ),
  { ssr: false },
);
export function Builder({
  categories: c,
  halls,
  hall,
  initial,
}: {
  categories: Category[];
  halls: { id: string; name: string }[];
  hall: string;
  initial: Plan | null;
}) {
  const base = c.find((x) => x.name === "Standard") ?? c[0];
  const [history, set] = useState(() => [
    initial ?? preset("standard", base.id),
  ]);
  const [i, go] = useState(0),
    [selected, pick] = useState(-1),
    [three, view] = useState(false),
    [place, adding] = useState(false),
    [msg, notify] = useState("");
  const p = history[i],
    seat = p.seats[selected];
  function edit(next: Partial<Plan>) {
    set([...history.slice(0, i + 1).slice(-60), { ...p, ...next }]);
    go(Math.min(60, i + 1));
    notify("");
  }
  function update(change: Partial<Plan["seats"][number]>) {
    edit({
      seats: p.seats.map((s, j) => (j === selected ? { ...s, ...change } : s)),
    });
  }
  const data = materialize(p, c),
    { seats } = data.layout;
  let issue = "";
  try {
    validate(p, c);
  } catch (e) {
    issue = (e as Error).message;
  }
  const json = JSON.stringify(p);
  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_320px]">
      <section className="min-w-0">
        <div className="flex flex-wrap gap-2">
          <button disabled={!i} aria-label="Undo" onClick={() => go(i - 1)}>
            <Undo2 size={16} />
          </button>
          <button
            disabled={i === history.length - 1}
            aria-label="Redo"
            onClick={() => go(i + 1)}
          >
            <Redo2 size={16} />
          </button>
          <button aria-pressed={!three} onClick={() => view(false)}>
            <Grid2X2 size={15} />
            2D plan
          </button>
          <button
            disabled={!!issue}
            aria-pressed={three}
            onClick={() => view(true)}
          >
            <Box size={16} />
            Live 3D
          </button>
          <button
            aria-pressed={place}
            onClick={() => {
              view(false);
              adding(!place);
            }}
          >
            <Armchair size={16} />
            Place seat
          </button>
        </div>
        <div className="mt-4 rounded-2xl border border-white/10 bg-radial from-[#262932] to-[#101116] p-4">
          {three && !issue ? (
            <Viewer
              data={data}
              seats={seats}
              appearance={{ doors: doors(p) }}
              selected={[String(selected)]}
              onSeatToggle={(s) => pick(+s.id)}
              onFallback={() => view(false)}
            />
          ) : (
            <svg
              className="h-[58vh] w-full"
              viewBox={[-p.width / 2 - 1, -1, p.width + 2, p.depth + 2].join(
                " ",
              )}
              onClick={(e) => {
                if (!place) return;
                const el = e.currentTarget,
                  pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(
                    el.getScreenCTM()!.inverse(),
                  );
                edit({
                  seats: [
                    ...p.seats,
                    {
                      x: +pt.x.toFixed(2),
                      z: +pt.y.toFixed(2),
                      row: Math.max(
                        0,
                        Math.min(
                          p.rows - 1,
                          Math.round((pt.y - 4) / p.spacing),
                        ),
                      ),
                      category: base.id,
                      model: "classic",
                    },
                  ],
                });
                pick(seats.length);
                adding(false);
              }}
            >
              <rect
                x={-p.width / 2}
                width={p.width}
                height={p.depth}
                fill="#181b23"
                stroke="#626875"
                strokeWidth=".06"
              />
              {p.aisles.map((x, j) => (
                <rect
                  key={j}
                  x={x - p.aisleWidth / 2}
                  y={1}
                  width={p.aisleWidth}
                  height={p.depth - 1}
                  fill="#ffffff0b"
                />
              ))}
              <path
                d={`M ${-p.screenWidth / 2} 1 Q 0 ${1 - p.arc / 80} ${p.screenWidth / 2} 1`}
                stroke="#a8ddff"
                strokeWidth=".16"
                fill="none"
              />
              <text y={1.8} textAnchor="middle" fontSize=".42" fill="#a8ddff">
                SCREEN
              </text>
              {doors(p).map((d) => (
                <text
                  key={d.id}
                  x={d.position[0]}
                  y={d.position[2] + 0.19}
                  textAnchor="middle"
                  fontSize=".45"
                  fill="#82efc4"
                >
                  {d.kind}
                </text>
              ))}
              {seats.map((s, j) => (
                <g
                  key={j}
                  transform={`translate(${s.xMeters} ${s.zMeters})`}
                  role="button"
                  tabIndex={0}
                  aria-label={s.code}
                  className="cursor-pointer"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") pick(j);
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    pick(j);
                  }}
                >
                  <rect
                    x={-0.32}
                    y={-0.35}
                    width=".64"
                    height=".7"
                    rx=".14"
                    fill={
                      selected === j
                        ? "#ff4658"
                        : s.model === "wheelchair"
                          ? "#218ac6"
                          : s.model === "recliner"
                            ? "#a56832"
                            : (s.category.colorHex ?? "#565b72")
                    }
                  />
                  <text textAnchor="middle" y=".08" fontSize=".24" fill="white">
                    {s.code}
                  </text>
                  <path d="M-.24 .26h.48" stroke="white" strokeWidth=".04" />
                </g>
              ))}
            </svg>
          )}
          <p className="text-center text-sm">
            {seats.length} seats · {p.width} × {p.depth} m ·{" "}
            {place
              ? "Click the floor to add a seat"
              : "Select a seat to edit it"}
          </p>
        </div>
        <p role="status" className="my-3 text-sm text-amber-200">
          {msg ||
            issue ||
            "Layout valid · Seats renumber automatically from left to right"}
        </p>
        {seat && (
          <div className="flex flex-wrap items-end gap-2">
            <strong>{seats[selected].code}</strong>
            {(["x", "z", "row"] as const).map((k) => (
              <label key={k}>
                {k === "row" ? "Row (1 = A)" : k.toUpperCase()}
                <input
                  type="number"
                  step={k === "row" ? 1 : 0.1}
                  value={seat[k] + Number(k === "row")}
                  onChange={(e) =>
                    update({ [k]: +e.target.value - Number(k === "row") })
                  }
                />
              </label>
            ))}
            <label>
              Category
              <select
                value={seat.category}
                onChange={(e) => update({ category: e.target.value })}
              >
                {c.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Seat type
              <select
                value={seat.model}
                onChange={(e) =>
                  update({ model: e.target.value as typeof seat.model })
                }
              >
                {["classic", "recliner", "wheelchair", "motion"].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <button
              onClick={() => {
                edit({ seats: p.seats.filter((_, j) => selected !== j) });
                pick(-1);
              }}
            >
              Remove seat
            </button>
          </div>
        )}
      </section>
      <aside className="space-y-4 rounded-2xl bg-[#202129] p-4">
        <form action={manage}>
          <input type="hidden" name="tab" value="Builder" />
          <input type="hidden" name="plan" value={json} />
          <label>
            Auditorium
            <select name="hall" defaultValue={hall}>
              {halls.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name}
                </option>
              ))}
            </select>
          </label>
          <div className="mt-3 flex gap-2">
            <button disabled={!!issue} name="mode" value="draft">
              Save draft
            </button>
            <button
              disabled={!!issue}
              name="mode"
              value="publish"
              className="bg-red-600"
            >
              Publish version
            </button>
          </div>
        </form>
        <label>
          Format preset
          <select
            value=""
            onChange={(e) => {
              edit(preset(e.target.value, base.id));
              pick(-1);
            }}
          >
            <option disabled value="">
              Choose a new plan
            </option>
            {Object.entries(formatPresets).map(([k, v]) => (
              <option key={k} value={k}>
                {v.name}
              </option>
            ))}
          </select>
        </label>
        <div className="grid grid-cols-2 gap-3">
          {(
            [
              "width",
              "depth",
              "height",
              "screenWidth",
              "screenHeight",
              "arc",
              "entrance",
              "exit",
              "aisleWidth",
              "rows",
              "columns",
              "pitch",
              "spacing",
              "rise",
              "slope",
            ] as const
          ).map((k) => (
            <label key={k}>
              {(
                {
                  columns: "Seats per row",
                  pitch: "Seat spacing",
                  spacing: "Row spacing",
                  rise: "Row rise",
                  arc: "Arc °",
                  slope: "Slope m/m",
                  entrance: "Rear entry X",
                  exit: "Front exit X",
                  screenWidth: "Screen width",
                  screenHeight: "Screen height",
                  aisleWidth: "Aisle width",
                } as Record<string, string>
              )[k] ?? k}
              <input
                type="number"
                step={["rows", "columns"].includes(k) ? 1 : 0.01}
                value={p[k]}
                onChange={(e) =>
                  edit({
                    [k]: Math.max(
                      ["rows", "columns", "width", "height", "depth"].includes(
                        k,
                      )
                        ? 1
                        : -100,
                      Math.min(k === "rows" ? 26 : 200, +e.target.value),
                    ),
                  })
                }
              />
            </label>
          ))}
        </div>
        <label>
          Aisle X positions (m, comma separated)
          <input
            key={p.aisles.join()}
            defaultValue={p.aisles.join()}
            onBlur={(e) =>
              edit({
                aisles: e.target.value.trim()
                  ? e.target.value.split(",").map(Number)
                  : [],
              })
            }
          />
        </label>
        <label>
          <input
            type="checkbox"
            checked={p.panorama}
            onChange={(e) => edit({ panorama: e.target.checked })}
          />{" "}
          Panoramic
        </label>
        <button
          onClick={() => {
            try {
              edit(
                generate(
                  p,
                  seat?.category ?? base.id,
                  seat?.model ?? p.seats[0]?.model,
                ),
              );
              pick(-1);
            } catch {
              notify("Check row counts and spacing");
            }
          }}
        >
          Regenerate all rows
        </button>
        <p className="text-xs text-gray-300">
          Regenerate to apply row count and spacing. This replaces all seats
          using the selected type and category.
        </p>
        <a
          className="block text-sm text-red-300"
          download="layout.json"
          href={
            "data:application/json;charset=utf-8," + encodeURIComponent(json)
          }
        >
          Export JSON ↓
        </a>
        <label>
          Import JSON
          <input
            type="file"
            accept=".json"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              try {
                if (file.size > 200000) throw Error();
                const next = schema.parse(JSON.parse(await file.text()));
                validate(next, c);
                edit(next);
                pick(-1);
              } catch {
                notify("Invalid layout file or unknown categories");
              }
            }}
          />
        </label>
      </aside>
    </div>
  );
}
