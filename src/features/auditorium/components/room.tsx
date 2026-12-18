import { useEffect, useMemo } from "react";
import {
  BackSide,
  BoxGeometry,
  DoubleSide,
  Shape,
  ExtrudeGeometry,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { SeatMapData } from "@/features/booking/lib/seat-map-types";

type Layout = SeatMapData["layout"];
type Point = [number, number, number];

export type RoomAppearance = {
  lighting?: {
    ambient: string;
    floorBounce: string;
    key: string;
    ambientIntensity: number;
    keyIntensity: number;
  };
  doors?: {
    id: string;
    position: Point;
    facesRear: boolean;
    kind: "entrance" | "exit";
  }[];
};

function Levels({
  layout,
  rows,
}: {
  layout: Layout;
  rows: { z: number; y: number }[];
}) {
  const geometries = useMemo(() => {
    const tiers: BoxGeometry[] = [],
      steps: BoxGeometry[] = [],
      paths: BoxGeometry[] = [],
      platforms: BoxGeometry[] = [];
    rows.forEach(({ y, z }, i) => {
      const start = i ? (rows[i - 1].z + z) / 2 : Math.max(0, z - 0.55);
      const end = rows[i + 1]
        ? (rows[i + 1].z + z) / 2
        : Math.min(layout.depthMeters, z + 0.55);
      if (y > 0 && end > start)
        tiers.push(
          new BoxGeometry(layout.widthMeters, y, end - start).translate(
            0,
            y / 2,
            (start + end) / 2,
          ),
        );
    });
    for (const aisle of layout.aisles) {
      aisle.points.slice(1).forEach((end, i) => {
        const start = aisle.points[i];
        const dx = end.xMeters - start.xMeters,
          dz = end.zMeters - start.zMeters;
        const length = Math.hypot(dx, dz);
        if (length === 0) return;
        const count = Math.ceil(length / 0.65);
        for (let j = 0; j < count; j++) {
          const t = (j + 0.5) / count,
            z = start.zMeters + dz * t;
          const y = rows.reduce(
            (closest, row) =>
              Math.abs(row.z - z) < Math.abs(closest.z - z) ? row : closest,
            { z: 0, y: 0 },
          ).y;
          (aisle.isStepFree ? paths : steps).push(
            new BoxGeometry(aisle.widthMeters, 0.025, length / count + 0.01)
              .rotateY(Math.atan2(dx, dz))
              .translate(start.xMeters + dx * t, y + 0.026, z),
          );
        }
      });
    }
    const motionGroups = new Map<string, Layout["seats"]>();
    for (const seat of layout.seats) {
      if (!seat.motionGroupId) continue;
      const group = motionGroups.get(seat.motionGroupId) ?? [];
      group.push(seat);
      motionGroups.set(seat.motionGroupId, group);
    }
    for (const group of motionGroups.values()) {
      const [seat] = group;
      const left = Math.min(
        ...group.map((item) => item.xMeters - (item.widthMeters ?? 0.66) / 2),
      );
      const right = Math.max(
        ...group.map((item) => item.xMeters + (item.widthMeters ?? 0.66) / 2),
      );
      platforms.push(
        new BoxGeometry(right - left, 0.08, 0.82).translate(
          (left + right) / 2,
          (seat.yMeters ?? 0) + 0.04,
          seat.zMeters,
        ),
      );
    }
    return [tiers, steps, paths, platforms].map((parts) => {
      const merged = parts.length ? mergeGeometries(parts) : null;
      parts.forEach((part) => part.dispose());
      return merged;
    });
  }, [layout, rows]);
  useEffect(
    () => () => geometries.forEach((geometry) => geometry?.dispose()),
    [geometries],
  );
  return geometries.map(
    (geometry, i) =>
      geometry && (
        <mesh key={i} geometry={geometry} raycast={() => {}}>
          <meshStandardMaterial
            color={["#302336", "#674451", "#433746", "#443842"][i]}
          />
        </mesh>
      ),
  );
}

function Box({
  size,
  at,
  color,
  glow = false,
}: {
  size: [number, number, number];
  at: [number, number, number];
  color: string;
  glow?: boolean;
}) {
  return (
    <mesh position={at} raycast={() => {}}>
      <boxGeometry args={size} />
      {glow ? (
        <meshBasicMaterial color={color} />
      ) : (
        <meshStandardMaterial color={color} />
      )}
    </mesh>
  );
}

// A still, original projection cue using the screen's local coordinates.
const projectionVertex = `
  varying vec2 screenPosition;
  void main() {
    screenPosition = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const projectionFragment = `
  uniform vec2 dimensions;
  uniform vec2 projectionWindow;
  varying vec2 screenPosition;
  void main() {
    vec2 uv = screenPosition / dimensions + vec2(0.5, 0.0);
    uv.x = projectionWindow.x + uv.x * projectionWindow.y;
    vec2 sky = (uv - vec2(0.62, 0.57)) * vec2(1.8, 1.0);
    float sun = 1.0 - smoothstep(0.10, 0.105, length(sky));
    float haze = exp(-5.0 * length(sky));
    float ridge = 0.28 + 0.07 * sin(uv.x * 12.0) + 0.04 * sin(uv.x * 27.0);
    vec3 color = mix(vec3(0.025, 0.04, 0.10), vec3(0.68, 0.17, 0.12), haze);
    color += sun * vec3(0.94, 0.49, 0.20);
    color *= mix(0.23, 1.0, smoothstep(ridge - 0.004, ridge + 0.004, uv.y));
    color *= 1.0 - 0.48 * smoothstep(0.30, 0.72, distance(uv, vec2(0.5)));
    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function Screen({
  screen,
  yaw = 0,
  projectionStart = 0,
  projectionWidth = 1,
}: {
  screen: Layout["screen"];
  yaw?: number;
  projectionStart?: number;
  projectionWidth?: number;
}) {
  const uniforms = useMemo(
    () => ({
      dimensions: { value: [screen.widthMeters, screen.heightMeters] },
      projectionWindow: { value: [projectionStart, projectionWidth] },
    }),
    [screen.widthMeters, screen.heightMeters, projectionStart, projectionWidth],
  );
  const geometry = useMemo(() => {
    const arc =
      screen.geometry === "FLAT" ||
      (screen.geometry === "PANORAMIC" && screen.arcDegrees === null)
        ? 0
        : ((screen.arcDegrees ?? 55) * Math.PI) / 180;
    const shape = new Shape();
    const edges = Array.from({ length: 25 }, (_, i) => {
      const t = i / 24 - 0.5;
      return arc === 0
        ? [t * screen.widthMeters, 0]
        : [
            (Math.sin(t * arc) * screen.widthMeters) / arc,
            ((1 - Math.cos(t * arc)) * screen.widthMeters) / arc,
          ];
    });
    edges.forEach(([x, z], i) =>
      i === 0 ? shape.moveTo(x, z) : shape.lineTo(x, z),
    );
    [...edges].reverse().forEach(([x, z]) => shape.lineTo(x, z - 0.06));
    shape.closePath();
    return new ExtrudeGeometry(shape, {
      depth: screen.heightMeters,
      bevelEnabled: false,
    })
      .rotateX(Math.PI / 2)
      .scale(1, -1, 1);
  }, [screen]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh
      position={[
        screen.centerXMeters,
        (screen.centerYMeters ?? 4) - screen.heightMeters / 2,
        screen.centerZMeters,
      ]}
      geometry={geometry}
      rotation={[0, yaw, 0]}
      raycast={() => {}}
    >
      <shaderMaterial
        side={DoubleSide}
        uniforms={uniforms}
        vertexShader={projectionVertex}
        fragmentShader={projectionFragment}
      />
    </mesh>
  );
}

export function Room({
  layout,
  enclosed,
  appearance,
}: {
  layout: Layout;
  enclosed: boolean;
  appearance?: RoomAppearance;
}) {
  const { widthMeters: w, depthMeters: d, heightMeters: h = 8 } = layout;
  const rows = useMemo(
    () =>
      layout.rows
        .flatMap((row) => {
          const seat = layout.seats.find((seat) => seat.rowId === row.id);
          return seat
            ? [{ z: seat.zMeters, y: row.elevationMeters ?? seat.yMeters ?? 0 }]
            : [];
        })
        .sort((a, b) => a.z - b.z),
    [layout],
  );
  const lighting = appearance?.lighting ?? {
    ambient: "#e8dcff",
    floorBounce: "#522138",
    key: "#ffd1b6",
    ambientIntensity: 2.3,
    keyIntensity: 2,
  };
  const doors =
    appearance?.doors ??
    layout.doors ??
    [-1, 1].flatMap((side): NonNullable<RoomAppearance["doors"]> => [
      {
        id: `front-${side}`,
        position: [side * (w / 2 - 1), 0, 0],
        facesRear: true,
        kind: "exit",
      },
      {
        id: `rear-${side}`,
        position: [side * (w / 2 - 1), 0, d],
        facesRear: false,
        kind: "entrance",
      },
    ]);
  return (
    <>
      <hemisphereLight
        args={[
          lighting.ambient,
          lighting.floorBounce,
          lighting.ambientIntensity * (enclosed ? 0.24 : 0.68),
        ]}
      />
      <directionalLight
        position={[-w / 3, h, d / 4]}
        intensity={lighting.keyIntensity * (enclosed ? 0.2 : 0.65)}
        color={lighting.key}
      />
      <Box size={[w, 0.22, d]} at={[0, -0.11, d / 2]} color="#221a2a" />
      <Levels layout={layout} rows={rows} />
      {[-1, 1].map((side) => (
        <group key={side}>
          <Box
            size={[0.16, enclosed ? h : 1, d]}
            at={[(side * w) / 2, enclosed ? h / 2 : 0.5, d / 2]}
            color="#3d2338"
          />
          <Box
            size={[0.08, 0.05, d]}
            at={[side * (w / 2 - 0.3), 0.75, d / 2]}
            color="#e45e58"
            glow
          />
        </group>
      ))}
      {enclosed && (
        <>
          <mesh
            position={[0, h, d / 2]}
            rotation={[-Math.PI / 2, 0, 0]}
            raycast={() => {}}
          >
            <planeGeometry args={[w, d]} />
            <meshStandardMaterial color="#19131f" side={BackSide} />
          </mesh>
          <Box size={[w, h, 0.12]} at={[0, h / 2, -0.12]} color="#211726" />
          <pointLight
            position={[
              layout.screen.centerXMeters,
              layout.screen.centerYMeters ?? 4,
              layout.screen.centerZMeters + 1,
            ]}
            color="#ff986a"
            intensity={85}
            distance={Math.min(d, 22)}
          />
          {[-1, 1].map((side) => (
            <Box
              key={side}
              size={[0.045, 0.035, d * 0.92]}
              at={[side * (w / 2 - 0.3), h * 0.67, d / 2]}
              color="#96414a"
              glow
            />
          ))}
        </>
      )}
      {doors.map(({ id, position: [x, y, z], facesRear, kind }) => (
        <group key={id}>
          <Box size={[1.15, 2.2, 0.15]} at={[x, y + 1.1, z]} color="#462135" />
          <Box
            size={[0.6, 0.16, 0.18]}
            at={[x, y + 2.35, z + (facesRear ? 0.05 : -0.05)]}
            color={kind === "exit" ? "#69db95" : "#e3bd76"}
            glow
          />
        </group>
      ))}
      <Screen
        screen={layout.screen}
        projectionStart={layout.screen.geometry === "PANORAMIC" ? 0.25 : 0}
        projectionWidth={layout.screen.geometry === "PANORAMIC" ? 0.5 : 1}
      />
      {layout.screen.geometry === "PANORAMIC" &&
        [-1, 1].map((side) => (
          <Screen
            key={side}
            yaw={(-side * Math.PI) / 2}
            projectionStart={side < 0 ? 0 : 0.75}
            projectionWidth={0.25}
            screen={{
              ...layout.screen,
              geometry: "FLAT",
              arcDegrees: null,
              widthMeters: d * 0.54,
              centerXMeters: side * (w / 2 - 0.16),
              centerZMeters: d * 0.34,
            }}
          />
        ))}
    </>
  );
}
