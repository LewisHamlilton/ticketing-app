import { prisma } from "@/server/db/client";

export type BookingEmailStatus = "SENT" | "PENDING" | "FAILED";

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character]!;
  });
}

export async function dispatchBookingConfirmationEmail(bookingId: string) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: {
      user: { select: { email: true, name: true } },
      items: { select: { seatCodeSnapshot: true } },
      showtime: {
        include: {
          movie: { select: { title: true } },
          event: { select: { title: true } },
          auditorium: {
            include: { cinema: { select: { name: true, timezone: true } } },
          },
        },
      },
    },
  });
  if (!booking || booking.status !== "CONFIRMED")
    return { status: "PENDING" as const, reason: "booking_not_confirmed" };
  const dedupeKey = "booking-confirmed:" + booking.id;
  const notification = await prisma.notification.findUnique({
    where: { dedupeKey },
    select: { id: true, emailStatus: true, sentAt: true },
  });
  if (!notification)
    return { status: "PENDING" as const, reason: "email_outbox_missing" };
  if (notification.emailStatus === "SENT" || notification.sentAt)
    return { status: "SENT" as const };

  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.RESEND_FROM?.trim();
  if (!apiKey || !from) {
    return {
      status: "PENDING" as const,
      reason: "email_provider_not_configured",
    };
  }
  if (!booking.user.email) {
    await prisma.notification.update({
      where: { id: notification.id },
      data: {
        emailStatus: "FAILED",
        lastDeliveryError: "The account has no email address.",
      },
    });
    return { status: "FAILED" as const, reason: "email_address_missing" };
  }

  const movieTitle =
    booking.showtime.movie?.title ??
    booking.showtime.event?.title ??
    "Cinema event";
  const cinemaName = booking.showtime.auditorium.cinema?.name ?? "Cinema";
  const appUrl = (
    process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"
  ).replace(/\/$/, "");
  const bookingUrl = appUrl + "/bookings/" + encodeURIComponent(booking.id);
  const seatText = booking.items
    .map((item) => item.seatCodeSnapshot)
    .join(", ");
  const startsAt = new Intl.DateTimeFormat("en", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: booking.showtime.auditorium.cinema?.timezone ?? "UTC",
  }).format(booking.showtime.startsAt);
  const safeTitle = escapeHtml(movieTitle);
  const safeCinema = escapeHtml(cinemaName);
  const safeReference = escapeHtml(booking.bookingReference);
  const safeSeats = escapeHtml(seatText);
  const safeBookingUrl = escapeHtml(bookingUrl);
  const greeting = booking.user.name
    ? `Hello ${escapeHtml(booking.user.name)},`
    : "Hello,";
  const html = `<div style="font-family:Arial,sans-serif;color:#171516"><p>${greeting}</p><h1>Booking confirmed</h1><p><strong>${safeTitle}</strong><br>${safeCinema}<br>${escapeHtml(startsAt)}</p><p>Seats: ${safeSeats}</p><p>Booking reference: <strong>${safeReference}</strong></p><p><a href="${safeBookingUrl}">View your tickets</a></p></div>`;
  const text = [
    booking.user.name ? `Hello ${booking.user.name},` : "Hello,",
    "Booking confirmed",
    movieTitle,
    cinemaName,
    startsAt,
    "Seats: " + seatText,
    "Booking reference: " + booking.bookingReference,
    "View your tickets: " + bookingUrl,
  ].join("\n");

  await prisma.notification.update({
    where: { id: notification.id },
    data: {
      deliveryAttempts: { increment: 1 },
      lastDeliveryError: null,
      emailStatus: "PENDING",
    },
  });
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + apiKey,
        "Content-Type": "application/json",
        "Idempotency-Key": "booking-confirmation/" + booking.id,
      },
      body: JSON.stringify({
        from,
        to: [booking.user.email],
        subject: "Your CineView 3D booking is confirmed",
        html,
        text,
      }),
      signal: AbortSignal.timeout(10_000),
      cache: "no-store",
    });
    if (!response.ok) throw new Error("provider_rejected_request");
    await prisma.notification.update({
      where: { id: notification.id },
      data: {
        sentAt: new Date(),
        emailStatus: "SENT",
        lastDeliveryError: null,
      },
    });
    return { status: "SENT" as const };
  } catch {
    await prisma.notification.update({
      where: { id: notification.id },
      data: {
        emailStatus: "FAILED",
        lastDeliveryError: "Email provider could not deliver the confirmation.",
      },
    });
    return { status: "FAILED" as const, reason: "provider_delivery_failed" };
  }
}
