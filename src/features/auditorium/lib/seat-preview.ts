import { Euler, MathUtils, Vector3 } from "three";
import type {
  SeatMapData,
  SeatMapSeat,
} from "@/features/booking/lib/seat-map-types";

export type PreviewOptics = {
  eyeHeightAboveSeatMeters?: number;
  verticalFovDegrees?: number;
};

export function seatPreviewView(
  layout: SeatMapData["layout"],
  seat: SeatMapSeat,
  optics: PreviewOptics = {},
) {
  const { screen } = layout;
  const rowElevation =
    layout.rows.find((row) => row.id === seat.rowId)?.elevationMeters ?? 0;
  // A stored seat elevation already includes its row elevation.
  const baseY = seat.yMeters ?? rowElevation;
  const surfaceHeight = seat.seatHeightMeters ?? 0.49;
  const [rx, ry, rz] = seat.rotationDegrees ?? [0, 180, 0];
  const orientation = new Euler(
    MathUtils.degToRad(rx),
    MathUtils.degToRad(ry),
    MathUtils.degToRad(rz),
  );
  const position = new Vector3(
    0,
    surfaceHeight + (optics.eyeHeightAboveSeatMeters ?? 0.69),
    0.07,
  )
    .applyEuler(orientation)
    .add(new Vector3(seat.xMeters, baseY, seat.zMeters));
  const target = new Vector3(
    screen.centerXMeters,
    screen.centerYMeters ?? 4,
    screen.centerZMeters,
  );
  const direction = target.clone().sub(position);
  const forward = new Vector3(0, 0, 1).applyEuler(orientation);
  const heading =
    Math.atan2(direction.x, direction.z) - Math.atan2(forward.x, forward.z);
  return {
    position,
    target,
    distanceMeters: direction.length(),
    horizontalAngle: MathUtils.radToDeg(
      Math.atan2(Math.sin(heading), Math.cos(heading)),
    ),
    verticalAngle: MathUtils.radToDeg(
      Math.atan2(direction.y, Math.hypot(direction.x, direction.z)),
    ),
    fov: MathUtils.clamp(optics.verticalFovDegrees ?? 55, 35, 80),
  };
}
