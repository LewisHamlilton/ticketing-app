import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/server/auth/authorization";
import { CheckoutError, getCheckoutQuote } from "@/server/services/checkout";

const schema = z.object({
  holdId: z.string().min(1).max(100),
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
      { error: "Sign in to continue checkout." },
      { status: 401 },
    );
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json(
      { error: "Checkout details are invalid." },
      { status: 400 },
    );
  try {
    const quote = await getCheckoutQuote({ ...parsed.data, userId: user.id });
    return NextResponse.json(
      {
        hold: { ...quote.hold, expiresAt: quote.hold.expiresAt.toISOString() },
        showtime: {
          ...quote.showtime,
          startsAt: quote.showtime.startsAt.toISOString(),
        },
        foodItems: quote.foodItems.map((item) => ({
          ...item,
          unitPriceMinor: item.unitPriceMinor.toString(),
        })),
        coupon: quote.coupon,
        totals: {
          subtotalMinor: quote.subtotalMinor.toString(),
          discountMinor: quote.discountMinor.toString(),
          serviceFeeMinor: quote.serviceFeeMinor.toString(),
          taxMinor: quote.taxMinor.toString(),
          totalMinor: quote.totalMinor.toString(),
          currency: quote.showtime.currency,
          taxBasisPoints: quote.taxBasisPoints,
        },
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    if (error instanceof CheckoutError)
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    return NextResponse.json(
      { error: "Could not calculate the current checkout total." },
      { status: 503 },
    );
  }
}
