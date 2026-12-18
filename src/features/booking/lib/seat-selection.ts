export type SeatStatus = "AVAILABLE" | "HELD" | "BOOKED" | "DISABLED";

export type SeatPrice = {
  id: string;
  status: SeatStatus;
  priceMinor: string;
};

export type HoldSnapshot = {
  status: "ACTIVE" | "CONVERTED" | "EXPIRED" | "RELEASED";
  expiresAt: Date | string;
} | null;

export function getEffectiveSeatStatus(
  status: "AVAILABLE" | "HELD" | "BOOKED" | "BLOCKED",
  hold: HoldSnapshot,
  now = new Date(),
): SeatStatus {
  if (status === "BLOCKED") return "DISABLED";
  if (status !== "HELD") return status;
  if (hold?.status === "CONVERTED") return "BOOKED";
  if (
    hold?.status === "EXPIRED" ||
    hold?.status === "RELEASED" ||
    (hold?.status === "ACTIVE" &&
      new Date(hold.expiresAt).getTime() <= now.getTime())
  ) {
    return "AVAILABLE";
  }
  return "HELD";
}

export type SelectionValidation = {
  valid: boolean;
  invalidSeatIds: string[];
  subtotalMinor: bigint;
};

export function validateSeatSelection(
  selectedSeatIds: string[],
  currentSeats: SeatPrice[],
): SelectionValidation {
  const seatById = new Map(currentSeats.map((seat) => [seat.id, seat]));
  const invalidSeatIds = selectedSeatIds.filter(
    (seatId) => seatById.get(seatId)?.status !== "AVAILABLE",
  );
  const valid = selectedSeatIds.length > 0 && invalidSeatIds.length === 0;
  const subtotalMinor = valid
    ? selectedSeatIds.reduce(
        (sum, seatId) => sum + BigInt(seatById.get(seatId)!.priceMinor),
        0n,
      )
    : 0n;
  return { valid, invalidSeatIds, subtotalMinor };
}
