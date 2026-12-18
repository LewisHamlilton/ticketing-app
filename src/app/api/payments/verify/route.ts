import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/server/auth/authorization";
import {
  PaymentError,
  verifyRazorpayCheckout,
} from "@/server/services/payments";

const schema = z.object({
  paymentId: z.string().min(1).max(100),
  razorpayOrderId: z.string().min(1).max(100),
  razorpayPaymentId: z.string().min(1).max(100),
  signature: z
    .string()
    .length(64)
    .regex(/^[a-f0-9]+$/i),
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
      { error: "Sign in to verify this payment." },
      { status: 401 },
    );
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json(
      { error: "Payment verification details are invalid." },
      { status: 400 },
    );
  try {
    const result = await verifyRazorpayCheckout({
      ...parsed.data,
      userId: user.id,
    });
    return NextResponse.json(result, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    if (error instanceof PaymentError)
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    return NextResponse.json(
      {
        error:
          "Payment verification is pending. Refresh booking status before retrying.",
      },
      { status: 503 },
    );
  }
}
