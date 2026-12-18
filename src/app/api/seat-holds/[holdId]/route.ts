import { NextResponse } from "next/server";
import { getCurrentUser } from "@/server/auth/authorization";
import { releaseSeatHold, SeatHoldError } from "@/server/services/seat-holds";

export async function DELETE(
  _request: Request,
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
      { error: "Sign in to release this hold." },
      { status: 401 },
    );
  const { holdId } = await params;
  try {
    return NextResponse.json(await releaseSeatHold(holdId, user.id), {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    if (error instanceof SeatHoldError)
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    return NextResponse.json(
      { error: "Could not release this hold." },
      { status: 503 },
    );
  }
}
