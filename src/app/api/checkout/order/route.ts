import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/server/auth/authorization";
import {
  CheckoutError,
  createCheckoutPaymentOrder,
} from "@/server/services/checkout";

const schema = z.object({
  holdId: z.string().min(1).max(100),
  idempotencyKey: z.string().min(8).max(100),
  foodItems: z
    .array(
      z.object({
        foodItemId: z.string().min(1).max(100),
        quantity: z.number().int().min(1).max(20),
      }),
    )
    .max(12),
  couponCode: z.string().max(64).optional().nullable(),
});

export async function POST(request: Request) {
  let user;
  try {
    user = await getCurrentUser();
  } catch {
    user = null;
  }
  if (!user)
    return NextResponse.json(
      { error: "Sign in to pay for this booking." },
      { status: 401 },
    );
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json(
      { error: "Checkout details are invalid." },
      { status: 400 },
    );
  try {
    const result = await createCheckoutPaymentOrder({
      ...parsed.data,
      userId: user.id,
    });
    return NextResponse.json(result, {
      status: result.replayed ? 200 : 201,
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    if (error instanceof CheckoutError)
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    return NextResponse.json(
      {
        error:
          "Could not create a payment order. Your hold remains governed by its timer.",
      },
      { status: 503 },
    );
  }
}
