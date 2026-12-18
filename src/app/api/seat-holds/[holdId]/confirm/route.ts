import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/server/auth/authorization";
import {
  confirmHeldBooking,
  SeatHoldError,
} from "@/server/services/seat-holds";

const schema = z.object({ idempotencyKey: z.string().min(8).max(128) });
export async function POST(
  request: Request,
  { params }: { params: Promise<{ holdId: string }> },
) {
  let user;
  try {
    user = await getCurrentUser();
  } catch {
    user = null;
  }
  if (!user)
    return NextResponse.json(
      { error: "Sign in before continuing checkout." },
      { status: 401 },
    );
  const input = schema.safeParse(await request.json().catch(() => null));
  if (!input.success)
    return NextResponse.json(
      { error: "A valid idempotency key is required." },
      { status: 400 },
    );
  const { holdId } = await params;
  try {
    const result = await confirmHeldBooking(
      holdId,
      user.id,
      input.data.idempotencyKey,
    );
    return NextResponse.json(
      {
        booking: {
          id: result.booking.id,
          bookingReference: result.booking.bookingReference,
          status: result.booking.status,
          totalMinor: result.booking.totalMinor.toString(),
          currency: result.booking.currency,
        },
        replayed: result.replayed,
      },
      {
        status: result.replayed ? 200 : 201,
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  } catch (error) {
    if (error instanceof SeatHoldError)
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    return NextResponse.json(
      {
        error:
          "Could not prepare checkout. Your seat hold remains authoritative.",
      },
      { status: 503 },
    );
  }
}
