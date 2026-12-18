import { NextResponse } from "next/server";
import { getCurrentUser } from "@/server/auth/authorization";
import {
  CancellationError,
  cancelBooking,
} from "@/server/services/cancellations";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ bookingId: string }> },
) {
  const user = await getCurrentUser().catch(() => null);
  if (!user)
    return NextResponse.json(
      { error: "Sign in to manage this booking." },
      { status: 401 },
    );
  const { bookingId } = await params;
  try {
    const result = await cancelBooking(user.id, bookingId);
    return NextResponse.json(result, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    if (error instanceof CancellationError)
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    return NextResponse.json(
      { error: "Booking cancellation could not be completed." },
      { status: 503 },
    );
  }
}
