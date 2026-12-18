import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/server/auth/authorization";
import {
  acquireSeatHold,
  currentSeatHold,
  SeatHoldError,
} from "@/server/services/seat-holds";

type Context = { params: Promise<{ showtimeId: string }> };
const schema = z.object({
  seatIds: z
    .array(z.string().min(1).max(100))
    .min(1)
    .max(10)
    .refine((ids) => new Set(ids).size === ids.length),
  idempotencyKey: z.string().min(8).max(96),
});
const json = (body: unknown, status = 200) =>
  NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });

async function authenticatedUser() {
  try {
    return await getCurrentUser();
  } catch {
    return null;
  }
}

export async function GET(_request: Request, { params }: Context) {
  const user = await authenticatedUser();
  if (!user) return json({ error: "Sign in to access your seat hold." }, 401);
  const { showtimeId } = await params;
  const hold = await currentSeatHold(showtimeId, user.id);
  return json({
    hold: hold
      ? {
          id: hold.id,
          expiresAt: hold.expiresAt.toISOString(),
          seatIds: hold.seats.map((seat) => seat.seatId),
        }
      : null,
  });
}

export async function POST(request: Request, { params }: Context) {
  const user = await authenticatedUser();
  if (!user) return json({ error: "Sign in before reserving seats." }, 401);
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return json(
      { error: "Select 1 to 10 unique seats and provide an idempotency key." },
      400,
    );
  const { showtimeId } = await params;
  try {
    const result = await acquireSeatHold({
      ...parsed.data,
      showtimeId,
      userId: user.id,
    });
    return json(
      {
        hold: {
          id: result.hold.id,
          expiresAt: result.hold.expiresAt.toISOString(),
          seatIds: result.seatIds,
        },
        replayed: result.replayed,
        realtime: result.realtime,
      },
      result.replayed ? 200 : 201,
    );
  } catch (error) {
    if (error instanceof SeatHoldError)
      return json(
        { error: error.message, unavailableSeatIds: error.unavailableSeatIds },
        error.status,
      );
    return json(
      {
        error:
          "Could not reserve those seats. Refresh availability and try again.",
      },
      503,
    );
  }
}
