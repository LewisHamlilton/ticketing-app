import { Text } from "@react-three/drei";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  EdgesGeometry,
  Group,
  InstancedMesh,
  Object3D,
  MathUtils,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { SeatMapSeat } from "@/features/booking/lib/seat-map-types";

function chair(recliner: boolean, wheelchair: boolean, motion: boolean) {
  const parts: BoxGeometry[] = [];
  function box(
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    tilt = 0,
  ) {
    parts.push(new BoxGeometry(w, h, d).rotateX(tilt).translate(x, y, z));
  }
  if (wheelchair) box(0.72, 0.025, 0.8, 0, 0.02, 0);
  else {
    box(0.48, 0.14, 0.49, 0, 0.42, 0);
    box(0.48, 0.49, 0.13, 0, 0.68, -0.24, recliner ? -0.24 : -0.1);
    box(0.27, 0.31, 0.29, 0, 0.19, -0.04);
    for (const x of [-0.285, 0.285]) box(0.09, 0.21, 0.53, x, 0.47, 0);
    if (motion) box(0.62, 0.15, 0.72, 0, 0.075, 0);
    if (recliner) {
      box(0.45, 0.16, 0.16, 0, 0.99, -0.32);
      box(0.46, 0.15, 0.25, 0, 0.37, 0.32);
    }
  }
  const geometries =
    recliner && !wheelchair
      ? [
          ...parts,
          new CylinderGeometry(0.038, 0.038, 0.015, 10).translate(
            0.285,
            0.583,
            0.15,
          ),
        ]
      : parts;
  const geometry = mergeGeometries(geometries);
  geometries.forEach((part) => part.dispose());
  return geometry;
}

export function placeSeat(object: Object3D, seat: SeatMapSeat) {
  object.position.set(seat.xMeters, seat.yMeters ?? 0, seat.zMeters);
  const [x, y, z] = seat.rotationDegrees ?? [0, 180, 0];
  object.rotation.set(
    MathUtils.degToRad(x),
    MathUtils.degToRad(y),
    MathUtils.degToRad(z),
  );
}

const colors = {
  AVAILABLE: "#ae9baa",
  BOOKED: "#494658",
  HELD: "#e2a845",
  DISABLED: "#2c2936",
};

function SeatBatch({
  seats,
  variant,
  selected,
  onToggle,
  onHover,
  interactive,
  recommendationScores,
}: {
  seats: SeatMapSeat[];
  variant: number;
  selected: readonly string[];
  onToggle: (seat: SeatMapSeat) => void;
  onHover: (seat: SeatMapSeat | null) => void;
  interactive: boolean;
  recommendationScores?: Record<string, number>;
}) {
  const ref = useRef<InstancedMesh>(null);
  const geometry = useMemo(
    () => chair(variant === 1, variant === 2, variant === 3),
    [variant],
  );
  useLayoutEffect(() => () => geometry.dispose(), [geometry]);
  useLayoutEffect(() => {
    const mesh = ref.current!;
    const pose = new Object3D();
    const color = new Color();
    seats.forEach((seat, index) => {
      placeSeat(pose, seat);
      pose.scale.x = seat.widthMeters
        ? seat.widthMeters / (variant === 2 ? 0.72 : 0.66)
        : 1;
      pose.updateMatrix();
      mesh.setMatrixAt(index, pose.matrix);
      mesh.setColorAt(
        index,
        color.set(
          selected.includes(seat.id)
            ? "#ff414f"
            : recommendationScores?.[seat.id] !== undefined
              ? `hsl(${Math.round(220 - recommendationScores[seat.id] * 1.8)} 78% 48%)`
              : seat.status === "AVAILABLE"
                ? (seat.category.colorHex ?? colors.AVAILABLE)
                : colors[seat.status],
        ),
      );
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [selected, seats, variant, recommendationScores]);
  return (
    <instancedMesh
      key={seats.length}
      ref={ref}
      args={[geometry, undefined, seats.length]}
      raycast={interactive ? InstancedMesh.prototype.raycast : () => {}}
      onPointerMove={(e) => {
        e.stopPropagation();
        onHover(seats[e.instanceId ?? -1] ?? null);
      }}
      onPointerOut={() => onHover(null)}
      onClick={(e) => {
        e.stopPropagation();
        const seat = seats[e.instanceId ?? -1];
        if (seat && e.delta < 5) {
          onHover(seat);
          onToggle(seat);
        }
      }}
    >
      <meshStandardMaterial roughness={0.8} />
    </instancedMesh>
  );
}

export function SeatInstances({
  seats,
  selected,
  toggle,
  onHoverChange,
  interactive = true,
  recommendationScores,
}: {
  seats: SeatMapSeat[];
  selected: readonly string[];
  toggle: (seat: SeatMapSeat) => void;
  onHoverChange?: (seat: SeatMapSeat | null) => void;
  interactive?: boolean;
  recommendationScores?: Record<string, number>;
}) {
  const [hover, setHover] = useState<string | null>(null);
  const batches = useMemo(() => {
    const groups: SeatMapSeat[][] = [[], [], [], []];
    for (const seat of seats)
      groups[
        seat.accessibility.wheelchair || seat.model === "wheelchair"
          ? 2
          : seat.model === "motion"
            ? 3
            : seat.model === "recliner" ||
                (!seat.model &&
                  /reclin|lux|premium|vip/i.test(seat.category.name))
              ? 1
              : 0
      ].push(seat);
    return groups;
  }, [seats]);
  const outline = useMemo(() => {
    const box = new BoxGeometry(0.7, 1.06, 0.86).translate(0, 0.53, 0);
    const edges = new EdgesGeometry(box);
    box.dispose();
    return edges;
  }, []);
  useLayoutEffect(() => () => outline.dispose(), [outline]);
  return (
    <>
      {batches.map(
        (batch, variant) =>
          batch.length > 0 && (
            <SeatBatch
              key={variant}
              variant={variant}
              seats={batch}
              selected={selected}
              interactive={interactive}
              recommendationScores={recommendationScores}
              onToggle={toggle}
              onHover={(seat) => {
                setHover(seat?.id ?? null);
                onHoverChange?.(seat);
              }}
            />
          ),
      )}
      {seats
        .filter(
          (seat) =>
            selected.includes(seat.id) || (interactive && seat.id === hover),
        )
        .map((seat) => (
          <group
            key={seat.id}
            ref={(group: Group | null) => {
              if (group) placeSeat(group, seat);
            }}
          >
            {selected.includes(seat.id) && (
              <lineSegments geometry={outline}>
                <lineBasicMaterial color="#fff1c8" />
              </lineSegments>
            )}
            <Text
              position={[0, 1.2, 0]}
              fontSize={seat.id === hover ? 0.24 : 0.3}
              anchorX="center"
              anchorY="middle"
              color={seat.id === hover ? "#fff" : "#fff1c8"}
              outlineWidth={0.025}
              outlineColor="#09070b"
              raycast={() => null}
            >
              {seat.code}
            </Text>
          </group>
        ))}
    </>
  );
}
