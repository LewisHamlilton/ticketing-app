import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import {
  AuthUnavailableError,
  getCurrentUser,
  LocalAccountUnavailableError,
} from "@/server/auth/users";

export async function GET() {
  if (
    !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim() ||
    !process.env.CLERK_SECRET_KEY?.trim()
  ) {
    return NextResponse.json(
      { error: "Authentication is not configured." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
  const { userId } = await auth();
  if (!userId)
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  try {
    const user = await getCurrentUser();
    if (!user) throw new LocalAccountUnavailableError();
    return NextResponse.json(
      { id: user.id, email: user.email, name: user.name, role: user.role },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    if (
      error instanceof LocalAccountUnavailableError ||
      error instanceof AuthUnavailableError
    ) {
      return NextResponse.json(
        { error: "Local account unavailable." },
        { status: 403, headers: { "Cache-Control": "no-store" } },
      );
    }
    throw error;
  }
}
