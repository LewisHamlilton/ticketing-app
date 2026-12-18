import { NextResponse } from "next/server";
import { getCurrentUser } from "@/server/auth/authorization";
import { dispatchBookingConfirmationEmail } from "@/server/services/booking-email";
import { prisma } from "@/server/db/client";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ bookingId: string }> },
) {
  const user = await getCurrentUser().catch(() => null);
  if (!user)
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 },
    );
  const { bookingId } = await params;
  const owned = await prisma.booking.findFirst({
    where: { id: bookingId, userId: user.id },
    select: { id: true },
  });
  if (!owned)
    return NextResponse.json(
      { error: "Booking was not found." },
      { status: 404 },
    );
  const result = await dispatchBookingConfirmationEmail(bookingId);
  return NextResponse.json(result, {
    headers: { "Cache-Control": "private, no-store" },
  });
}
