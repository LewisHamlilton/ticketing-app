import Link from "next/link";
import { requireAuth } from "@/server/auth/authorization";

export default async function BookingsPage() {
  await requireAuth("/bookings");
  return (
    <main className="mx-auto min-h-screen max-w-4xl px-5 py-16 text-white">
      <h1 className="text-3xl font-semibold">My bookings</h1>
      <p className="mt-3 text-white/60">
        Booking history will appear here when booking is available.
      </p>
      <p className="mt-3 text-xs text-white/40">
        Booking is not yet enabled in this project phase.
      </p>
      <Link className="mt-8 inline-block text-sm text-[#ff777c]" href="/">
        Explore movies
      </Link>
    </main>
  );
}
