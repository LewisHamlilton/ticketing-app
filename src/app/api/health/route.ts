import { NextResponse } from "next/server";
import { getHealthPayload } from "@/server/health";

export function GET() {
  return NextResponse.json(getHealthPayload());
}
