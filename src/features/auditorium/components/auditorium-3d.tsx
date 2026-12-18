"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import {
  Component,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type ComponentRef,
  type ReactNode,
} from "react";
import { MathUtils, PerspectiveCamera, Vector3, type Camera } from "three";
import type {
  SeatMapData,
  SeatMapSeat,
} from "@/features/booking/lib/seat-map-types";
import { Room, type RoomAppearance } from "./room";
import { SeatInstances } from "./seat-instances";
import { seatPreviewView, type PreviewOptics } from "../lib/seat-preview";

const presets = ["Isometric", "Top down", "Front", "Rear"] as const;
type Preset = (typeof presets)[number];
type CameraBounds = { minDistance: number; maxDistance: number };

function setPerspectiveFov(camera: Camera, target: number, amount = 1) {
  if (camera instanceof PerspectiveCamera) {
    camera.fov = MathUtils.lerp(camera.fov, target, amount);
    camera.updateProjectionMatrix();
  }
}

function CameraRig({
  layout,
  preset,
  revision,
  eye,
  bounds,
  optics,
}: {
  layout: SeatMapData["layout"];
  preset: Preset;
  revision: number;
  eye?: SeatMapSeat;
  bounds?: CameraBounds;
  optics?: PreviewOptics;
}) {
  const { camera, invalidate, gl } = useThree();
  const head = useRef({ yaw: 0, pitch: 0 });
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const flight = useRef<{
    position: Vector3;
    target: Vector3;
    elapsed: number;
    fov: number;
  } | null>(null);
  useEffect(() => {
    const { widthMeters: w, depthMeters: d } = layout;
    const span = Math.max(w, d);
    const target = new Vector3(0, 0, d / 2);
    const position = new Vector3(
      ...(
        {
          Isometric: [span * 0.72, span * 0.88, d * 1.35],
          "Top down": [0, span * 1.45, d / 2 + 0.01],
          Front: [0, span * 0.62, -d * 0.55],
          Rear: [0, span * 0.62, d * 1.55],
        } satisfies Record<Preset, [number, number, number]>
      )[preset],
    );
    const view = eye ? seatPreviewView(layout, eye, optics) : undefined;
    if (view) {
      position.copy(view.position);
      target.copy(view.target);
    }
    const fov = view?.fov ?? 48;
    head.current = { yaw: 0, pitch: 0 };
    gl.domElement.setAttribute("data-motion", "moving");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      camera.position.copy(position);
      controls.current?.target.copy(target);
      if (eye) camera.lookAt(target);
      else controls.current?.update();
      setPerspectiveFov(camera, fov);
      gl.domElement.setAttribute("data-motion", "ready");
      flight.current = null;
    } else flight.current = { position, target, elapsed: 0, fov };
    invalidate();
  }, [camera, gl, invalidate, layout, preset, revision, eye, optics]);
  useEffect(() => {
    if (!eye) return;
    const canvas = gl.domElement;
    let pointer: { id: number; x: number; y: number } | undefined;
    function start(event: PointerEvent) {
      if (pointer || event.button !== 0) return;
      pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
      canvas.setPointerCapture(event.pointerId);
    }
    function drag(event: PointerEvent) {
      if (!pointer || pointer.id !== event.pointerId) return;
      head.current.yaw = MathUtils.clamp(
        head.current.yaw - (event.clientX - pointer.x) * 0.003,
        -0.52,
        0.52,
      );
      head.current.pitch = MathUtils.clamp(
        head.current.pitch - (event.clientY - pointer.y) * 0.003,
        -0.3,
        0.3,
      );
      pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
      invalidate();
    }
    function stop(event: PointerEvent) {
      if (pointer?.id === event.pointerId) pointer = undefined;
    }
    canvas.addEventListener("pointerdown", start);
    canvas.addEventListener("pointermove", drag);
    canvas.addEventListener("lostpointercapture", stop);
    return () => {
      canvas.removeEventListener("pointerdown", start);
      canvas.removeEventListener("pointermove", drag);
      canvas.removeEventListener("lostpointercapture", stop);
      if (pointer && canvas.hasPointerCapture(pointer.id))
        canvas.releasePointerCapture(pointer.id);
    };
  }, [eye, gl, invalidate]);
  useFrame((_, delta) => {
    const move = flight.current;
    const orbit = controls.current;
    if (!orbit) return;
    if (move) {
      const duration = eye ? 1.75 : 0.85;
      const previous = MathUtils.smootherstep(move.elapsed, 0, duration);
      move.elapsed += Math.min(delta, 0.08);
      const progress = MathUtils.smootherstep(move.elapsed, 0, duration);
      const t = progress === 1 ? 1 : (progress - previous) / (1 - previous);
      camera.position.lerp(move.position, t);
      orbit.target.lerp(move.target, t);
      setPerspectiveFov(camera, move.fov, t);
      if (progress === 1) {
        gl.domElement.setAttribute("data-motion", "ready");
        flight.current = null;
      } else invalidate();
    }
    if (eye) {
      camera.lookAt(orbit.target);
      camera.rotateY(head.current.yaw);
      camera.rotateX(head.current.pitch);
    } else if (move) orbit.update();
  });
  return (
    <OrbitControls
      ref={controls}
      enabled={!eye}
      onStart={() => {
        gl.domElement.setAttribute("data-motion", "ready");
        flight.current = null;
      }}
      minDistance={bounds?.minDistance ?? 1}
      maxDistance={
        bounds?.maxDistance ??
        Math.max(layout.widthMeters, layout.depthMeters) * 4
      }
      maxPolarAngle={eye ? Math.PI : Math.PI / 2 - 0.015}
    />
  );
}

function GraphicsStatus({
  onLost,
  onMetrics,
}: {
  onLost: () => void;
  onMetrics?: (calls: number, triangles: number) => void;
}) {
  const { gl, invalidate } = useThree();
  useEffect(() => {
    const canvas = gl.domElement;
    const lost = (event: Event) => {
      event.preventDefault();
      onLost();
    };
    canvas.addEventListener("webglcontextlost", lost);
    const frame = requestAnimationFrame(() => {
      if (onMetrics) {
        invalidate();
        requestAnimationFrame(() =>
          onMetrics(gl.info.render.calls, gl.info.render.triangles),
        );
      }
    });
    return () => {
      canvas.removeEventListener("webglcontextlost", lost);
      cancelAnimationFrame(frame);
    };
  }, [gl, invalidate, onLost, onMetrics]);
  return null;
}

class GraphicsBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export type Auditorium3DProps = {
  data: SeatMapData;
  appearance?: RoomAppearance;
  cameraBounds?: CameraBounds;
  seats: SeatMapSeat[];
  selected: readonly string[];
  onSeatToggle: (seat: SeatMapSeat) => void;
  onFallback: () => void;
  onMetrics?: ComponentProps<typeof GraphicsStatus>["onMetrics"];
  previewOptics?: PreviewOptics;
  initialPreviewSeatId?: string;
  recommendationScores?: Record<string, number>;
};

export function Auditorium3D({
  data,
  appearance,
  cameraBounds,
  seats,
  selected,
  onSeatToggle,
  onFallback,
  onMetrics,
  previewOptics,
  initialPreviewSeatId,
  recommendationScores,
}: Auditorium3DProps) {
  const [preset, setPreset] = useState<Preset>("Isometric");
  const [revision, setRevision] = useState(0);
  const [preview, setPreview] = useState(initialPreviewSeatId);
  const [comparison, setComparison] = useState<string>();
  const [inspectionId, setInspectionId] = useState("");
  const [fov, setFov] = useState(previewOptics?.verticalFovDegrees ?? 55);
  const optics = useMemo(
    () => ({
      eyeHeightAboveSeatMeters: previewOptics?.eyeHeightAboveSeatMeters,
      verticalFovDegrees: fov,
    }),
    [previewOptics?.eyeHeightAboveSeatMeters, fov],
  );
  const [hoveredSeat, setHoveredSeat] = useState<SeatMapSeat | null>(null);
  const [lost, setLost] = useState(false);
  const onLost = useCallback(() => setLost(true), []);
  const [fullscreenError, setFullscreenError] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const orderedSeats = useMemo(
    () =>
      [...seats].sort(
        (a, b) => a.rowOrder - b.rowOrder || a.seatNumber - b.seatNumber,
      ),
    [seats],
  );
  const eye = seats.find((seat) => seat.id === preview);
  const secondEye =
    eye && comparison !== eye.id
      ? seats.find((seat) => seat.id === comparison)
      : undefined;
  const inspectionSeat =
    seats.find((seat) => seat.id === inspectionId) ??
    hoveredSeat ??
    seats.find((seat) => seat.id === selected[0]) ??
    orderedSeats[0];
  function adjacent(seat: SeatMapSeat, step: number) {
    return orderedSeats[
      (orderedSeats.indexOf(seat) + step + orderedSeats.length) %
        orderedSeats.length
    ];
  }
  function changePreview(id: string) {
    if (id === comparison) setComparison(preview);
    setPreview(id);
  }
  function backToOverview() {
    setPreview(undefined);
    setComparison(undefined);
  }
  const fallback = (
    <div role="status" className="p-6">
      <p>
        3D graphics are unavailable. Your seat selection is still available in
        2D.
      </p>
      <button className="mt-3 underline" onClick={onFallback}>
        Use 2D seat map
      </button>
    </div>
  );
  const button =
    "rounded border border-white/25 px-3 py-2 text-sm hover:bg-white/10";
  if (!seats.length)
    return <p role="status">This auditorium has no seats to display.</p>;
  return (
    <GraphicsBoundary fallback={fallback}>
      {lost ? (
        fallback
      ) : (
        <div
          ref={container}
          className="fullscreen:flex fullscreen:flex-col overflow-auto rounded-xl border border-white/15 bg-[#16111d] text-white"
        >
          <div className="flex flex-wrap items-center gap-2 p-3">
            {presets.map((name) => (
              <button
                key={name}
                className={button}
                aria-pressed={!eye && preset === name}
                onClick={() => {
                  backToOverview();
                  setPreset(name);
                  setRevision((n) => n + 1);
                }}
              >
                {name}
              </button>
            ))}
            <button
              className={button}
              onClick={() => {
                backToOverview();
                setPreset("Isometric");
                setRevision((n) => n + 1);
              }}
            >
              Reset camera
            </button>
            {!eye && (
              <button
                className={button}
                onClick={() => setPreview(inspectionSeat?.id)}
              >
                View from this seat
              </button>
            )}
            <button
              className={button}
              onClick={async () => {
                try {
                  if (document.fullscreenElement === container.current)
                    await document.exitFullscreen();
                  else await container.current?.requestFullscreen();
                  setFullscreenError(false);
                } catch {
                  setFullscreenError(true);
                }
              }}
            >
              Toggle fullscreen
            </button>
            <button className={button} onClick={onFallback}>
              Use 2D seat map
            </button>
          </div>
          {fullscreenError && (
            <p role="status" className="px-3">
              Fullscreen is unavailable in this browser.
            </p>
          )}
          <p className="px-3 pb-2 text-xs text-white/75">
            {eye
              ? "Drag to look around from your seat. This view is a simulation."
              : "Drag to orbit, pinch or scroll to zoom, and right-drag or use two fingers to pan. Select a seat for booking, or choose a seat to preview."}
          </p>
          <div className="flex flex-wrap items-center gap-3 px-3 pb-3 text-sm">
            <label>
              {eye ? "Preview seat" : "Inspect seat"}{" "}
              <select
                className="rounded bg-neutral-800 p-2"
                value={eye?.id ?? inspectionSeat?.id ?? ""}
                onChange={(e) =>
                  eye
                    ? changePreview(e.target.value)
                    : setInspectionId(e.target.value)
                }
              >
                {orderedSeats.map((seat) => (
                  <option key={seat.id} value={seat.id}>
                    {seat.code} · {seat.category.name}
                  </option>
                ))}
              </select>
            </label>
            {eye && (
              <>
                <button
                  className={button}
                  onClick={() => changePreview(adjacent(eye, -1).id)}
                >
                  Previous seat
                </button>
                <button
                  className={button}
                  onClick={() => changePreview(adjacent(eye, 1).id)}
                >
                  Next seat
                </button>
                <button className={button} onClick={backToOverview}>
                  Back to seats
                </button>
                <button
                  className={button}
                  onClick={() =>
                    setComparison(secondEye ? undefined : adjacent(eye, 1).id)
                  }
                  disabled={orderedSeats.length < 2}
                >
                  {secondEye ? "Close comparison" : "Compare seats"}
                </button>
                <label>
                  Field of view{" "}
                  <select
                    className="rounded bg-neutral-800 p-2"
                    value={fov}
                    onChange={(e) => setFov(Number(e.target.value))}
                  >
                    {[
                      ...new Set([
                        45,
                        55,
                        65,
                        previewOptics?.verticalFovDegrees ?? 55,
                      ]),
                    ]
                      .sort((a, b) => a - b)
                      .map((value) => (
                        <option key={value} value={value}>
                          {value}°
                        </option>
                      ))}
                  </select>
                </label>
                {secondEye && (
                  <label>
                    Compare with{" "}
                    <select
                      className="rounded bg-neutral-800 p-2"
                      value={secondEye.id}
                      onChange={(e) => setComparison(e.target.value)}
                    >
                      {orderedSeats
                        .filter((seat) => seat.id !== eye.id)
                        .map((seat) => (
                          <option key={seat.id} value={seat.id}>
                            {seat.code}
                          </option>
                        ))}
                    </select>
                  </label>
                )}
              </>
            )}
          </div>
          <div
            className={
              secondEye
                ? "grid gap-2 md:grid-cols-2 md:[div:fullscreen_&]:flex-1"
                : "min-h-0 [div:fullscreen_&]:flex-1"
            }
          >
            {(secondEye ? [eye, secondEye] : [eye]).map((view, index) => (
              <div
                key={index}
                className="relative h-[clamp(320px,58vh,650px)] [div:fullscreen_&]:h-full"
                data-testid={
                  index === 0 ? "auditorium-canvas" : "comparison-canvas"
                }
              >
                <Canvas
                  style={view ? { touchAction: "none" } : undefined}
                  frameloop="demand"
                  dpr={[1, 1.5]}
                  camera={{
                    position: [
                      data.layout.widthMeters,
                      data.layout.depthMeters,
                      data.layout.depthMeters * 1.3,
                    ],
                    fov: 48,
                  }}
                  fallback={fallback}
                  gl={{ antialias: true, powerPreference: "low-power" }}
                >
                  <color attach="background" args={["#17121e"]} />
                  <GraphicsStatus
                    onLost={onLost}
                    onMetrics={index === 0 ? onMetrics : undefined}
                  />
                  <CameraRig
                    layout={data.layout}
                    preset={preset}
                    revision={revision}
                    eye={view}
                    bounds={cameraBounds}
                    optics={optics}
                  />
                  <Room
                    layout={data.layout}
                    enclosed={!!view}
                    appearance={appearance}
                  />
                  <SeatInstances
                    seats={seats}
                    selected={view ? [] : selected}
                    interactive={!view}
                    recommendationScores={recommendationScores}
                    toggle={(seat) => {
                      if (!view) {
                        setInspectionId(seat.id);
                        onSeatToggle(seat);
                        setPreview(seat.id);
                      }
                    }}
                    onHoverChange={view ? undefined : setHoveredSeat}
                  />
                </Canvas>
                {view && (
                  <SeatPreviewDetails seat={view} data={data} optics={optics} />
                )}
                {hoveredSeat && !view && (
                  <p
                    role="status"
                    className="pointer-events-none absolute top-3 right-3 rounded-lg bg-black/85 px-3 py-2 text-xs"
                  >
                    {hoveredSeat.code} · {hoveredSeat.category.name} ·{" "}
                    {hoveredSeat.status.toLowerCase()} ·{" "}
                    {formatPrice(hoveredSeat, data.currency)}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </GraphicsBoundary>
  );
}

function formatPrice(seat: SeatMapSeat, currency: string) {
  return new Intl.NumberFormat("en", { style: "currency", currency }).format(
    Number(seat.priceMinor) / 100,
  );
}

function SeatPreviewDetails({
  seat,
  data,
  optics,
}: {
  seat: SeatMapSeat;
  data: SeatMapData;
  optics: PreviewOptics;
}) {
  const { distanceMeters, horizontalAngle, verticalAngle } = seatPreviewView(
    data.layout,
    seat,
    optics,
  );
  const angle = (value: number) =>
    `${value < -0.05 ? "−" : value > 0.05 ? "+" : ""}${Math.abs(value).toFixed(1)}°`;
  return (
    <div className="pointer-events-none absolute inset-x-3 bottom-3 rounded-xl bg-black/85 p-3 text-xs">
      <p role="status" className="text-sm font-semibold">
        View from {seat.code} · Simulation
      </p>
      <p className="text-white/80">
        Row {seat.rowLabel} · Seat {seat.seatNumber} · {seat.category.name} ·{" "}
        {formatPrice(seat, data.currency)}
      </p>
      <dl className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-white/90">
        <div>
          <dt>Screen distance</dt>
          <dd>{distanceMeters.toFixed(1)} m</dd>
        </div>
        <div>
          <dt>Horizontal angle</dt>
          <dd>{angle(horizontalAngle)}</dd>
        </div>
        <div>
          <dt>Vertical angle</dt>
          <dd>{angle(verticalAngle)}</dd>
        </div>
      </dl>
    </div>
  );
}
