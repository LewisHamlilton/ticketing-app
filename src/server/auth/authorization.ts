import { auth } from "@clerk/nextjs/server";
import { notFound, redirect } from "next/navigation";
import { safeReturnTo } from "@/features/auth/lib/redirect";
import { prisma } from "@/server/db/client";
import {
  getCurrentUser,
  LocalAccountUnavailableError,
} from "@/server/auth/users";
import type { User } from "@/generated/prisma/client";

export { getCurrentUser } from "@/server/auth/users";

function clerkIsConfigured() {
  return Boolean(
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim() &&
    process.env.CLERK_SECRET_KEY?.trim(),
  );
}

export async function requireAuth(returnTo = "/profile"): Promise<User> {
  if (!clerkIsConfigured()) redirect("/auth-unavailable");
  const { userId } = await auth();
  if (!userId) {
    const target = safeReturnTo(returnTo);
    redirect(`/sign-in?redirect_url=${encodeURIComponent(target)}`);
  }
  try {
    const user = await getCurrentUser();
    if (!user) throw new LocalAccountUnavailableError();
    return user;
  } catch (error) {
    if (error instanceof LocalAccountUnavailableError) {
      redirect("/account-unavailable");
    }
    throw error;
  }
}

export async function requireAdmin(returnTo = "/admin"): Promise<User> {
  const user = await requireAuth(returnTo);
  if (user.role !== "ADMIN") notFound();
  return user;
}

export async function requireVenueLayoutManager(
  auditoriumId: string,
): Promise<User> {
  const user = await requireAuth(
    `/organizer/studio?hall=${encodeURIComponent(auditoriumId)}`,
  );
  if (user.role === "ADMIN") return user;
  const auditorium = await prisma.auditorium.findUnique({
    where: { id: auditoriumId },
    select: { eventVenueId: true },
  });
  if (!auditorium?.eventVenueId) notFound();
  const membership = await prisma.eventVenueOrganizer.findUnique({
    where: {
      eventVenueId_userId: {
        eventVenueId: auditorium.eventVenueId,
        userId: user.id,
      },
    },
    select: { userId: true },
  });
  if (!membership) notFound();
  return user;
}

export async function requireBookingOwner(bookingId: string): Promise<User> {
  const user = await requireAuth(`/bookings/${encodeURIComponent(bookingId)}`);
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    select: { userId: true },
  });
  if (!booking || booking.userId !== user.id) notFound();
  return user;
}

export async function requireTicketOwner(ticketId: string): Promise<User> {
  const user = await requireAuth(`/tickets/${encodeURIComponent(ticketId)}`);
  const ticket = await prisma.ticket.findUnique({
    where: { id: ticketId },
    select: {
      bookingItem: { select: { booking: { select: { userId: true } } } },
    },
  });
  if (!ticket || ticket.bookingItem.booking.userId !== user.id) notFound();
  return user;
}
