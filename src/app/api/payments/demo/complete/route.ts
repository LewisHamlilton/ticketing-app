import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/server/auth/authorization";
import { completeDemoPayment, PaymentError } from "@/server/services/payments";

const schema = z.object({ paymentId: z.string().min(1).max(100) });
export async function POST(request: Request) {
  let user;
  try {
    user = await getCurrentUser();
  } catch {
    user = null;
  }
  if (!user)
    return NextResponse.json(
      { error: "Sign in to complete checkout." },
      { status: 401 },
    );
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json(
      { error: "Payment details are invalid." },
      { status: 400 },
    );
  try {
    const result = await completeDemoPayment(user.id, parsed.data.paymentId);
    return NextResponse.json(result, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    if (error instanceof PaymentError)
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    console.error("Demo payment completion failed.", {
      errorType: error instanceof Error ? error.name : "UnknownError",
    });
    return NextResponse.json(
      { error: "Demo payment could not be completed." },
      { status: 503 },
    );
  }
}
