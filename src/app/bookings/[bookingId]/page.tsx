import { requireBookingOwner } from "@/server/auth/authorization";

export default async function BookingDetailPage({
  params,
}: PageProps<"/bookings/[bookingId]">) {
  const { bookingId } = await params;
  await requireBookingOwner(bookingId);
  return (
    <main className="min-h-screen px-5 py-16 text-white">
      <h1 className="text-2xl font-semibold">Booking details</h1>
      <p className="mt-3 text-white/60">
        Booking details are not available in this project phase.
      </p>
    </main>
  );
}
