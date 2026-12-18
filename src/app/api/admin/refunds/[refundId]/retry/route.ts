import { NextResponse } from "next/server";
import { getCurrentUser } from "@/server/auth/authorization";
import { retryRefundAsAdmin } from "@/server/services/payments";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ refundId: string }> },
) {
  let user;
  try {
    user = await getCurrentUser();
  } catch {
    user = null;
  }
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
  const { refundId } = await params;
  const refund = await retryRefundAsAdmin(refundId).catch(() => null);
  if (!refund)
    return NextResponse.json(
      { error: "Refund record was not found." },
      { status: 404 },
    );
  return NextResponse.json(
    { refund: { ...refund, amountMinor: refund.amountMinor.toString() } },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
