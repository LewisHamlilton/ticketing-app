import { NextResponse } from "next/server";
import {
  PaymentError,
  processRazorpayWebhook,
} from "@/server/services/payments";

export async function POST(request: Request) {
  const rawBody = await request.text();
  if (rawBody.length > 1_000_000)
    return NextResponse.json(
      { error: "Webhook body is too large." },
      { status: 413 },
    );
  try {
    const result = await processRazorpayWebhook({
      rawBody,
      signature: request.headers.get("x-razorpay-signature"),
      eventId: request.headers.get("x-razorpay-event-id"),
    });
    return NextResponse.json({ received: true, duplicate: result.duplicate });
  } catch (error) {
    if (error instanceof PaymentError)
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    return NextResponse.json(
      {
        error: "Webhook processing failed. The provider may retry this event.",
      },
      { status: 503 },
    );
  }
}
