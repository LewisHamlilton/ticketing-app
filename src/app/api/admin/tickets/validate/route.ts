import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/server/auth/authorization";
import {
  TicketValidationError,
  validateTicketForAdmission,
} from "@/server/services/tickets";

const schema = z.object({ qrToken: z.string().min(20).max(512) });
export async function POST(request: Request) {
  const user = await getCurrentUser().catch(() => null);
  if (!user)
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 },
    );
  if (user.role !== "ADMIN")
    return NextResponse.json(
      { error: "Administrator access required." },
      { status: 403 },
    );
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json(
      { error: "A valid ticket QR token is required." },
      { status: 400 },
    );
  try {
    return NextResponse.json(
      await validateTicketForAdmission(parsed.data.qrToken, user.id),
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    if (error instanceof TicketValidationError)
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    return NextResponse.json(
      { error: "Ticket validation is temporarily unavailable." },
      { status: 503 },
    );
  }
}
