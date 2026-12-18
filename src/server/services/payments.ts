import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/server/db/client";
import { clearSeatHoldCache } from "@/server/services/realtime-events";
import { dispatchBookingConfirmationEmail } from "@/server/services/booking-email";
import {
  assertTicketQrConfiguration,
  createTicketQrToken,
  hashTicketQrToken,
} from "@/server/services/ticket-qr";

export class PaymentError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
    this.name = "PaymentError";
  }
}

export function verifyHmacSha256(
  payload: string,
  signature: string,
  secret: string,
) {
  if (!/^[a-f0-9]{64}$/i.test(signature)) return false;
  const expected = createHmac("sha256", secret).update(payload).digest();
  const received = Buffer.from(signature, "hex");
  return (
    received.length === expected.length && timingSafeEqual(expected, received)
  );
}

function razorpayConfig() {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();
  if (
    !keyId ||
    !keySecret ||
    !webhookSecret ||
    !keyId.startsWith("rzp_test_")
  ) {
    throw new PaymentError(
      "Razorpay test credentials are not configured.",
      503,
    );
  }
  return { keyId, keySecret, webhookSecret };
}

async function fetchRazorpayPayment(
  id: string,
  keyId: string,
  keySecret: string,
) {
  const response = await fetch(
    "https://api.razorpay.com/v1/payments/" + encodeURIComponent(id),
    {
      headers: {
        Authorization:
          "Basic " + Buffer.from(keyId + ":" + keySecret).toString("base64"),
      },
      signal: AbortSignal.timeout(10_000),
      cache: "no-store",
    },
  );
  if (!response.ok)
    throw new PaymentError(
      "Razorpay payment could not be verified. Retry or contact support.",
      502,
    );
  return response.json() as Promise<{
    id: string;
    order_id: string;
    amount: number;
    currency: string;
    status: string;
    captured: boolean;
  }>;
}

type CapturedPayment = {
  paymentId: string;
  providerPaymentId: string;
  amountMinor: bigint;
  currency: string;
};
type AppliedPayment = {
  result: "confirmed" | "refunded" | "pending";
  bookingId?: string;
  showtimeId?: string;
  seatIds?: string[];
  refundId?: string;
};

async function applyCapturedInTransaction(
  tx: Prisma.TransactionClient,
  event: CapturedPayment,
): Promise<AppliedPayment> {
  const payment = await tx.payment.findUnique({
    where: { id: event.paymentId },
    include: {
      booking: {
        include: {
          items: true,
          foodOrders: true,
          seatHold: {
            include: { seats: { select: { seatId: true } } },
          },
        },
      },
    },
  });
  if (!payment) throw new PaymentError("Payment attempt was not found.", 404);
  if (
    payment.providerPaymentId &&
    payment.providerPaymentId !== event.providerPaymentId
  )
    throw new PaymentError(
      "Payment attempt was already linked to a different provider payment.",
      409,
    );
  if (payment.status === "CAPTURED" && payment.booking.status === "CONFIRMED")
    return { result: "confirmed", bookingId: payment.booking.id };
  await tx.payment.update({
    where: { id: payment.id },
    data: {
      providerPaymentId: event.providerPaymentId,
      status: "CAPTURED",
      capturedAt: new Date(),
    },
  });

  const invalidAmount =
    payment.amountMinor !== event.amountMinor ||
    payment.currency !== event.currency.toUpperCase();
  const hold = payment.booking.seatHold;
  const now = new Date();
  const validWindow =
    payment.booking.status === "PENDING_PAYMENT" &&
    payment.booking.paymentExpiresAt !== null &&
    payment.booking.paymentExpiresAt > now &&
    hold?.status === "ACTIVE" &&
    hold.expiresAt > now;
  if (invalidAmount || !validWindow || !hold) {
    const seatIds = hold?.seats.map((seat) => seat.seatId).sort() ?? [];
    if (payment.booking.status === "PENDING_PAYMENT") {
      await tx.bookingItem.deleteMany({
        where: { bookingId: payment.booking.id },
      });
      await tx.foodOrder.updateMany({
        where: { bookingId: payment.booking.id, status: "AWAITING_PAYMENT" },
        data: { status: "CANCELLED" },
      });
      if (payment.booking.couponId) {
        await tx.coupon.updateMany({
          where: { id: payment.booking.couponId, redeemedCount: { gt: 0 } },
          data: { redeemedCount: { decrement: 1 } },
        });
      }
      await tx.booking.update({
        where: { id: payment.booking.id },
        data: { status: "EXPIRED" },
      });
    }
    if (hold?.status === "ACTIVE") {
      for (const seatId of seatIds) {
        await tx.$queryRawUnsafe(
          'SELECT "seatId" FROM "ShowtimeSeat" WHERE "showtimeId" = $1 AND "seatId" = $2 FOR UPDATE',
          payment.booking.showtimeId,
          seatId,
        );
      }
      await tx.showtimeSeat.updateMany({
        where: {
          showtimeId: payment.booking.showtimeId,
          holdId: hold.id,
          status: "HELD",
        },
        data: { status: "AVAILABLE", holdId: null },
      });
      await tx.seatHold.update({
        where: { id: hold.id },
        data: { status: "EXPIRED", releasedAt: now },
      });
    }
    if (payment.provider !== "RAZORPAY" || event.amountMinor <= 0n) {
      await tx.payment.update({
        where: { id: payment.id },
        data: { status: "FAILED" },
      });
      return {
        result: "refunded",
        showtimeId: payment.booking.showtimeId,
        seatIds,
      };
    }
    const idempotencyKey = "late-payment-" + payment.id;
    const refund = await tx.refund.upsert({
      where: { idempotencyKey },
      create: {
        paymentId: payment.id,
        amountMinor: event.amountMinor,
        currency: event.currency.toUpperCase(),
        status: "PENDING",
        reason: invalidAmount
          ? "Captured amount or currency did not match the server order."
          : "Payment was captured after the seat hold expired.",
        idempotencyKey,
      },
      update: {},
      select: { id: true },
    });
    return {
      result: "refunded",
      refundId: refund.id,
      showtimeId: payment.booking.showtimeId,
      seatIds,
    };
  }

  const seatIds = hold.seats.map((seat) => seat.seatId).sort();
  for (const seatId of seatIds) {
    await tx.$queryRawUnsafe(
      'SELECT "seatId" FROM "ShowtimeSeat" WHERE "showtimeId" = $1 AND "seatId" = $2 FOR UPDATE',
      payment.booking.showtimeId,
      seatId,
    );
  }
  const lockedSeats = await tx.showtimeSeat.findMany({
    where: {
      showtimeId: payment.booking.showtimeId,
      seatId: { in: seatIds },
      holdId: hold.id,
      status: "HELD",
    },
    select: { seatId: true },
  });
  if (
    lockedSeats.length !== seatIds.length ||
    payment.booking.items.length !== seatIds.length
  ) {
    await tx.bookingItem.deleteMany({
      where: { bookingId: payment.booking.id },
    });
    await tx.foodOrder.updateMany({
      where: { bookingId: payment.booking.id, status: "AWAITING_PAYMENT" },
      data: { status: "CANCELLED" },
    });
    if (payment.booking.couponId) {
      await tx.coupon.updateMany({
        where: { id: payment.booking.couponId, redeemedCount: { gt: 0 } },
        data: { redeemedCount: { decrement: 1 } },
      });
    }
    await tx.booking.update({
      where: { id: payment.booking.id },
      data: { status: "EXPIRED" },
    });
    await tx.showtimeSeat.updateMany({
      where: {
        showtimeId: payment.booking.showtimeId,
        holdId: hold.id,
        status: "HELD",
      },
      data: { status: "AVAILABLE", holdId: null },
    });
    await tx.seatHold.update({
      where: { id: hold.id },
      data: { status: "EXPIRED", releasedAt: now },
    });
    if (payment.provider !== "RAZORPAY" || event.amountMinor <= 0n) {
      await tx.payment.update({
        where: { id: payment.id },
        data: { status: "FAILED" },
      });
      return {
        result: "refunded",
        showtimeId: payment.booking.showtimeId,
        seatIds,
      };
    }
    const idempotencyKey = "late-payment-" + payment.id;
    const refund = await tx.refund.upsert({
      where: { idempotencyKey },
      create: {
        paymentId: payment.id,
        amountMinor: event.amountMinor,
        currency: event.currency.toUpperCase(),
        status: "PENDING",
        reason: "Seat inventory could not be finalized after payment capture.",
        idempotencyKey,
      },
      update: {},
      select: { id: true },
    });
    return {
      result: "refunded",
      refundId: refund.id,
      showtimeId: payment.booking.showtimeId,
      seatIds,
    };
  }
  await tx.showtimeSeat.updateMany({
    where: {
      showtimeId: payment.booking.showtimeId,
      seatId: { in: seatIds },
      holdId: hold.id,
      status: "HELD",
    },
    data: { status: "BOOKED", holdId: null },
  });
  await tx.seatHold.update({
    where: { id: hold.id },
    data: { status: "CONVERTED", releasedAt: now },
  });
  await tx.booking.update({
    where: { id: payment.booking.id },
    data: { status: "CONFIRMED", confirmedAt: now },
  });
  for (const item of payment.booking.items) {
    const ticketId = "tkt_" + randomBytes(16).toString("hex");
    const token = createTicketQrToken(ticketId);
    await tx.ticket.upsert({
      where: { bookingItemId: item.id },
      create: {
        id: ticketId,
        bookingItemId: item.id,
        ticketCode: "CV-" + randomBytes(7).toString("hex").toUpperCase(),
        qrTokenHash: hashTicketQrToken(token),
      },
      update: {},
    });
  }
  await tx.foodOrder.updateMany({
    where: { bookingId: payment.booking.id, status: "AWAITING_PAYMENT" },
    data: { status: "PLACED" },
  });
  await tx.auditLog.create({
    data: {
      userId: payment.booking.userId,
      action: "PAYMENT_CAPTURED_BOOKING_CONFIRMED",
      entityType: "Booking",
      entityId: payment.booking.id,
      metadata: { paymentId: payment.id },
    },
  });
  await tx.notification.upsert({
    where: { dedupeKey: "booking-confirmed:" + payment.booking.id },
    create: {
      userId: payment.booking.userId,
      channel: "EMAIL",
      kind: "BOOKING_CONFIRMED",
      title: "Your CineView booking is confirmed",
      body:
        "Your booking " + payment.booking.bookingReference + " is confirmed.",
      payload: { bookingId: payment.booking.id },
      dedupeKey: "booking-confirmed:" + payment.booking.id,
      emailStatus: "PENDING",
    },
    update: {},
  });
  return {
    result: "confirmed",
    bookingId: payment.booking.id,
    showtimeId: payment.booking.showtimeId,
    seatIds,
  };
}

async function applyCaptured(event: CapturedPayment): Promise<AppliedPayment> {
  const result = await prisma.$transaction(
    (tx) => applyCapturedInTransaction(tx, event),
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      maxWait: 5000,
      timeout: 15000,
    },
  );
  if (result.showtimeId && result.seatIds) {
    try {
      await clearSeatHoldCache(result.showtimeId, result.seatIds);
    } catch {
      /* Clients reconcile from PostgreSQL after reconnect. */
    }
  }
  if (result.refundId) await processRazorpayRefund(result.refundId);
  if (result.result === "confirmed" && result.bookingId) {
    try {
      await dispatchBookingConfirmationEmail(result.bookingId);
    } catch {
      /* Email delivery is an outbox concern and cannot undo a confirmed booking. */
    }
  }
  return result;
}

export async function verifyRazorpayCheckout(input: {
  userId: string;
  paymentId: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  signature: string;
}) {
  const config = razorpayConfig();
  const payment = await prisma.payment.findUnique({
    where: { id: input.paymentId },
    include: { booking: { select: { userId: true } } },
  });
  if (
    !payment ||
    payment.booking.userId !== input.userId ||
    payment.provider !== "RAZORPAY" ||
    payment.providerOrderId !== input.razorpayOrderId
  )
    throw new PaymentError("Payment order was not found.", 404);
  if (
    !verifyHmacSha256(
      input.razorpayOrderId + "|" + input.razorpayPaymentId,
      input.signature,
      config.keySecret,
    )
  )
    throw new PaymentError("Payment signature could not be verified.", 400);
  const providerPayment = await fetchRazorpayPayment(
    input.razorpayPaymentId,
    config.keyId,
    config.keySecret,
  );
  if (providerPayment.order_id !== payment.providerOrderId)
    throw new PaymentError(
      "Payment order does not match the server order.",
      400,
    );
  if (!providerPayment.captured && providerPayment.status !== "captured") {
    if (providerPayment.status === "authorized")
      await prisma.payment.update({
        where: { id: payment.id },
        data: {
          providerPaymentId: providerPayment.id,
          status: "AUTHORIZED",
          authorizedAt: new Date(),
        },
      });
    throw new PaymentError(
      "Payment is not captured yet. The seat hold remains active while we wait for the payment provider.",
      409,
    );
  }
  const result = await applyCaptured({
    paymentId: payment.id,
    providerPaymentId: providerPayment.id,
    amountMinor: BigInt(providerPayment.amount),
    currency: providerPayment.currency,
  });
  return { paymentId: payment.id, ...result };
}

export async function completeDemoPayment(userId: string, paymentId: string) {
  try {
    assertTicketQrConfiguration();
  } catch {
    throw new PaymentError(
      "Secure ticket issuance is not configured. Your payment was not processed; retry after the service restarts or contact support.",
      503,
    );
  }
  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: { booking: { select: { userId: true } } },
  });
  if (!payment || payment.booking.userId !== userId)
    throw new PaymentError("Payment attempt was not found.", 404);
  if (payment.provider !== "DEMO")
    throw new PaymentError(
      "This payment must be completed through Razorpay Checkout.",
      409,
    );
  const result = await applyCaptured({
    paymentId: payment.id,
    providerPaymentId: payment.providerPaymentId ?? "demo_" + payment.id,
    amountMinor: payment.amountMinor,
    currency: payment.currency,
  });
  return { paymentId: payment.id, ...result };
}

export async function failRazorpayPayment(
  orderId: string,
  providerPaymentId?: string,
) {
  const payment = await prisma.payment.findUnique({
    where: { providerOrderId: orderId },
  });
  if (!payment || payment.status === "CAPTURED") return false;
  await prisma.payment.update({
    where: { id: payment.id },
    data: {
      status: "FAILED",
      ...(providerPaymentId ? { providerPaymentId } : {}),
    },
  });
  await prisma.auditLog.create({
    data: {
      action: "PAYMENT_FAILED",
      entityType: "Payment",
      entityId: payment.id,
      metadata: { provider: "RAZORPAY" },
    },
  });
  return true;
}

export async function processRazorpayWebhook(input: {
  rawBody: string;
  signature: string | null;
  eventId: string | null;
}) {
  const config = razorpayConfig();
  if (
    !input.signature ||
    !input.eventId ||
    input.eventId.length > 128 ||
    !verifyHmacSha256(input.rawBody, input.signature, config.webhookSecret)
  )
    throw new PaymentError("Webhook signature is invalid.", 401);
  let payload: {
    event?: string;
    payload?: {
      payment?: {
        entity?: {
          id?: string;
          order_id?: string;
          amount?: number;
          currency?: string;
        };
      };
    };
  };
  try {
    payload = JSON.parse(input.rawBody);
  } catch {
    throw new PaymentError("Webhook body is invalid.", 400);
  }
  const eventType = payload.event;
  const entity = payload.payload?.payment?.entity;
  const result = await prisma.$transaction(
    async (tx) => {
      try {
        await tx.paymentWebhookEvent.create({
          data: { id: input.eventId!, eventType: eventType ?? "unknown" },
        });
      } catch (error) {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === "P2002"
        )
          return { duplicate: true as const, applied: null };
        throw error;
      }
      let applied: AppliedPayment | null = null;
      if (
        eventType === "payment.captured" &&
        entity?.id &&
        entity.order_id &&
        Number.isSafeInteger(entity.amount) &&
        entity.currency
      ) {
        const payment = await tx.payment.findUnique({
          where: { providerOrderId: entity.order_id },
        });
        if (!payment || payment.provider !== "RAZORPAY")
          throw new PaymentError("Webhook payment order is unknown.", 404);
        applied = await applyCapturedInTransaction(tx, {
          paymentId: payment.id,
          providerPaymentId: entity.id,
          amountMinor: BigInt(entity.amount!),
          currency: entity.currency,
        });
      } else if (eventType === "payment.failed" && entity?.order_id) {
        const payment = await tx.payment.findUnique({
          where: { providerOrderId: entity.order_id },
        });
        if (payment && payment.status !== "CAPTURED")
          await tx.payment.update({
            where: { id: payment.id },
            data: {
              status: "FAILED",
              ...(entity.id ? { providerPaymentId: entity.id } : {}),
            },
          });
      }
      await tx.paymentWebhookEvent.update({
        where: { id: input.eventId! },
        data: { processedAt: new Date() },
      });
      return { duplicate: false as const, applied };
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      maxWait: 5000,
      timeout: 15000,
    },
  );
  if (result.applied?.showtimeId && result.applied.seatIds) {
    try {
      await clearSeatHoldCache(
        result.applied.showtimeId,
        result.applied.seatIds,
      );
    } catch {
      /* Database state remains authoritative. */
    }
  }
  if (result.applied?.refundId)
    await processRazorpayRefund(result.applied.refundId);
  if (result.applied?.result === "confirmed" && result.applied.bookingId) {
    try {
      await dispatchBookingConfirmationEmail(result.applied.bookingId);
    } catch {
      /* Provider delivery can be retried by the booking owner. */
    }
  }
  return {
    duplicate: result.duplicate,
    result: result.applied?.result ?? "accepted",
  };
}

export async function processRazorpayRefund(refundId: string) {
  const refund = await prisma.refund.findUnique({
    where: { id: refundId },
    include: { payment: true },
  });
  if (
    !refund ||
    refund.status === "PROCESSED" ||
    refund.payment.provider !== "RAZORPAY" ||
    !refund.payment.providerPaymentId
  )
    return;
  const config = razorpayConfig();
  try {
    const response = await fetch(
      "https://api.razorpay.com/v1/payments/" +
        encodeURIComponent(refund.payment.providerPaymentId) +
        "/refund",
      {
        method: "POST",
        headers: {
          Authorization:
            "Basic " +
            Buffer.from(config.keyId + ":" + config.keySecret).toString(
              "base64",
            ),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount: Number(refund.amountMinor),
          receipt: refund.idempotencyKey,
          notes: { reason: refund.reason ?? "CineView reconciliation" },
        }),
        signal: AbortSignal.timeout(10_000),
        cache: "no-store",
      },
    );
    if (!response.ok) return;
    const providerRefund = (await response.json()) as { id: string };
    await prisma.$transaction([
      prisma.refund.update({
        where: { id: refund.id },
        data: {
          status: "PROCESSED",
          providerRefundId: providerRefund.id,
          processedAt: new Date(),
        },
      }),
      prisma.payment.update({
        where: { id: refund.paymentId },
        data: { status: "REFUNDED" },
      }),
    ]);
  } catch {
    /* Keep pending for admin reconciliation. */
  }
}

export async function retryRefundAsAdmin(refundId: string) {
  await processRazorpayRefund(refundId);
  return prisma.refund.findUnique({
    where: { id: refundId },
    select: {
      id: true,
      status: true,
      amountMinor: true,
      currency: true,
      providerRefundId: true,
    },
  });
}

export async function getConfirmedBooking(userId: string, paymentId: string) {
  const payment = await prisma.payment.findFirst({
    where: { id: paymentId, booking: { userId } },
    include: {
      booking: {
        include: {
          items: { include: { ticket: true } },
          foodOrders: { include: { items: true } },
          showtime: {
            include: {
              movie: true,
              event: true,
              auditorium: {
                include: {
                  cinema: { include: { city: true } },
                  eventVenue: { include: { city: true } },
                },
              },
            },
          },
          user: { select: { email: true } },
          payments: {
            where: {
              status: { in: ["CAPTURED", "PARTIALLY_REFUNDED", "REFUNDED"] },
            },
            include: { refunds: true },
          },
          coupon: { select: { code: true } },
        },
      },
    },
  });
  if (!payment || payment.booking.status !== "CONFIRMED") return null;
  return payment;
}
