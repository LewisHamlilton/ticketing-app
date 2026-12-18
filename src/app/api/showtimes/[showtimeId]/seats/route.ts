import { NextResponse } from "next/server";
import { z } from "zod";
import {
  getSeatMapData,
  validateShowtimeSeatSelection,
} from "@/server/services/seat-map";

const selectionSchema = z.object({
  seatIds: z
    .array(z.string().min(1).max(100))
    .min(1)
    .max(10)
    .refine((seatIds) => new Set(seatIds).size === seatIds.length),
});

type RouteContext = { params: Promise<{ showtimeId: string }> };

function noStoreJson(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

export async function GET(_request: Request, { params }: RouteContext) {
  const { showtimeId } = await params;
  try {
    const data = await getSeatMapData(showtimeId);
    if (!data) {
      return noStoreJson({ error: "This showtime is unavailable." }, 404);
    }
    return noStoreJson(data);
  } catch {
    return noStoreJson(
      { error: "Seat availability could not be loaded." },
      503,
    );
  }
}

export async function POST(request: Request, { params }: RouteContext) {
  const { showtimeId } = await params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return noStoreJson({ error: "Invalid request body." }, 400);
  }
  const parsed = selectionSchema.safeParse(body);
  if (!parsed.success) {
    return noStoreJson({ error: "Select between 1 and 10 unique seats." }, 400);
  }

  try {
    const result = await validateShowtimeSeatSelection(
      showtimeId,
      parsed.data.seatIds,
    );
    if (!result) {
      return noStoreJson({ error: "This showtime is unavailable." }, 404);
    }
    return noStoreJson(
      {
        valid: result.valid,
        invalidSeatIds: result.invalidSeatIds,
        subtotalMinor: result.subtotalMinor.toString(),
        currency: result.currency,
        seatStatuses: result.seatStatuses,
        held: false,
        message: result.valid
          ? "Seats are available at this moment. This check does not hold or reserve them."
          : "Some selected seats are no longer available. Refresh the map and choose again.",
      },
      result.valid ? 200 : 409,
    );
  } catch {
    return noStoreJson(
      { error: "Seat availability could not be checked." },
      503,
    );
  }
}
