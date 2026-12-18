import "dotenv/config";
import { createHmac } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "@/server/db/client";
import { acquireSeatHold, expireSeatHold } from "@/server/services/seat-holds";
import {
  createCheckoutPaymentOrder,
  getCheckoutQuote,
} from "@/server/services/checkout";
import {
  completeDemoPayment,
  processRazorpayWebhook,
} from "@/server/services/payments";
import {
  getTicketForOwner,
  getTicketPdfData,
  validateTicketForAdmission,
} from "@/server/services/tickets";
import { createTicketPdf } from "@/server/services/ticket-pdf";
import { cancelBooking } from "@/server/services/cancellations";

const suffix = Date.now() + "_" + Math.random().toString(36).slice(2, 8);
const clerkUserId = "user_checkout_" + suffix;
const webhookEventIds = [
  "evt_success_" + suffix,
  "evt_failed_" + suffix,
  "evt_late_" + suffix,
];
const oldRazorpayConfig = {
  keyId: process.env.RAZORPAY_KEY_ID,
  keySecret: process.env.RAZORPAY_KEY_SECRET,
  webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET,
};
const originalFetch = globalThis.fetch;
let internalUserId = "";
let adminUserId = "";
const oldTicketQrSecret = process.env.TICKET_QR_SECRET;
const oldResendConfig = {
  key: process.env.RESEND_API_KEY,
  from: process.env.RESEND_FROM,
};
const acquired: Array<{ showtimeId: string; seatId: string; holdId: string }> =
  [];

function webhook(
  event: string,
  entity: Record<string, unknown>,
  eventId: string,
) {
  const rawBody = JSON.stringify({ event, payload: { payment: { entity } } });
  const signature = createHmac("sha256", "test_webhook_secret")
    .update(rawBody)
    .digest("hex");
  return processRazorpayWebhook({ rawBody, signature, eventId });
}

async function createOrderForSeat(
  seat: { showtimeId: string; seatId: string },
  index: number,
  withExtras = false,
) {
  const hold = await acquireSeatHold({
    showtimeId: seat.showtimeId,
    seatIds: [seat.seatId],
    userId: internalUserId,
    idempotencyKey: "checkout_hold_" + suffix + "_" + index,
  });
  acquired.push({
    showtimeId: seat.showtimeId,
    seatId: seat.seatId,
    holdId: hold.hold.id,
  });
  const input = {
    userId: internalUserId,
    holdId: hold.hold.id,
    idempotencyKey: "payment_order_" + suffix + "_" + index,
    foodItems: withExtras
      ? [{ foodItemId: "food-cinema-marina-popcorn-small", quantity: 1 }]
      : [],
    couponCode: withExtras ? "WELCOME-DEMO" : null,
  };
  if (withExtras) {
    const quote = await getCheckoutQuote(input);
    expect(
      quote.foodItems.reduce(
        (sum, item) => sum + item.unitPriceMinor * BigInt(item.quantity),
        0n,
      ),
    ).toBe(650n);
    expect(quote.coupon?.code).toBe("WELCOME-DEMO");
    expect(quote.discountMinor).toBe((quote.subtotalMinor * 1000n) / 10000n);
    await expect(
      getCheckoutQuote({ ...input, couponCode: "NOT-A-COUPON" }),
    ).rejects.toThrow("invalid or no longer active");
  }
  return createCheckoutPaymentOrder(input);
}

describe("checkout and payment lifecycle", () => {
  afterAll(async () => {
    globalThis.fetch = originalFetch;
    if (oldRazorpayConfig.keyId === undefined)
      delete process.env.RAZORPAY_KEY_ID;
    else process.env.RAZORPAY_KEY_ID = oldRazorpayConfig.keyId;
    if (oldRazorpayConfig.keySecret === undefined)
      delete process.env.RAZORPAY_KEY_SECRET;
    else process.env.RAZORPAY_KEY_SECRET = oldRazorpayConfig.keySecret;
    if (oldRazorpayConfig.webhookSecret === undefined)
      delete process.env.RAZORPAY_WEBHOOK_SECRET;
    else process.env.RAZORPAY_WEBHOOK_SECRET = oldRazorpayConfig.webhookSecret;
    if (oldTicketQrSecret === undefined) delete process.env.TICKET_QR_SECRET;
    else process.env.TICKET_QR_SECRET = oldTicketQrSecret;
    if (oldResendConfig.key === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = oldResendConfig.key;
    if (oldResendConfig.from === undefined) delete process.env.RESEND_FROM;
    else process.env.RESEND_FROM = oldResendConfig.from;

    if (internalUserId) {
      const bookings = await prisma.booking.findMany({
        where: { userId: internalUserId },
        select: { id: true, couponId: true },
      });
      const bookingIds = bookings.map((item) => item.id);
      for (const couponId of bookings
        .map((item) => item.couponId)
        .filter((id): id is string => Boolean(id))) {
        await prisma.coupon.updateMany({
          where: { id: couponId, redeemedCount: { gt: 0 } },
          data: { redeemedCount: { decrement: 1 } },
        });
      }
      const items = await prisma.bookingItem.findMany({
        where: { bookingId: { in: bookingIds } },
        select: { id: true, showtimeId: true, seatId: true },
      });
      const orders = await prisma.foodOrder.findMany({
        where: { bookingId: { in: bookingIds } },
        select: { id: true },
      });
      const payments = await prisma.payment.findMany({
        where: { bookingId: { in: bookingIds } },
        select: { id: true },
      });
      await prisma.showtimeSeat.updateMany({
        where: {
          OR: acquired.map((item) => ({
            showtimeId: item.showtimeId,
            seatId: item.seatId,
          })),
        },
        data: { status: "AVAILABLE", holdId: null },
      });
      await prisma.ticket.deleteMany({
        where: { bookingItemId: { in: items.map((item) => item.id) } },
      });
      await prisma.bookingItem.deleteMany({
        where: { bookingId: { in: bookingIds } },
      });
      await prisma.foodOrderItem.deleteMany({
        where: { foodOrderId: { in: orders.map((item) => item.id) } },
      });
      await prisma.foodOrder.deleteMany({
        where: { id: { in: orders.map((item) => item.id) } },
      });
      await prisma.refund.deleteMany({
        where: { paymentId: { in: payments.map((item) => item.id) } },
      });
      await prisma.payment.deleteMany({
        where: { id: { in: payments.map((item) => item.id) } },
      });
      await prisma.booking.deleteMany({ where: { id: { in: bookingIds } } });
      await prisma.showtimeSeat.updateMany({
        where: { holdId: { in: acquired.map((item) => item.holdId) } },
        data: { status: "AVAILABLE", holdId: null },
      });
      await prisma.seatHold.deleteMany({
        where: { id: { in: acquired.map((item) => item.holdId) } },
      });
      await prisma.paymentWebhookEvent.deleteMany({
        where: { id: { in: webhookEventIds } },
      });
      await prisma.user.deleteMany({ where: { id: internalUserId } });
    }
    if (adminUserId)
      await prisma.user.deleteMany({ where: { id: adminUserId } });
    await prisma.$disconnect();
  });

  it("confirms captured orders once, keeps failed orders retryable, and refunds late captures", async () => {
    process.env.TICKET_QR_SECRET =
      "integration-test-ticket-secret-longer-than-32-bytes";
    delete process.env.RESEND_API_KEY;
    delete process.env.RESEND_FROM;
    process.env.RAZORPAY_KEY_ID = "rzp_test_checkout";
    process.env.RAZORPAY_KEY_SECRET = "local_test_key_secret";
    process.env.RAZORPAY_WEBHOOK_SECRET = "test_webhook_secret";
    globalThis.fetch = async (input, init) => {
      const url = String(input);
      if (url.endsWith("/orders")) {
        const request = JSON.parse(String(init?.body)) as {
          amount: number;
          currency: string;
        };
        return Response.json({
          id: "order_test_" + Math.random().toString(36).slice(2, 10),
          ...request,
        });
      }
      if (url.includes("/refund"))
        return Response.json(
          { error: "Test refund stays pending for reconciliation." },
          { status: 503 },
        );
      return new Response(null, { status: 404 });
    };
    const user = await prisma.user.create({
      data: {
        clerkUserId,
        email: clerkUserId + "@example.test",
        name: "Checkout test user",
      },
    });
    internalUserId = user.id;
    const showtimeId = "showtime-demo-sg-003";
    const seats = await prisma.showtimeSeat.findMany({
      where: { showtimeId, status: "AVAILABLE" },
      select: { showtimeId: true, seatId: true },
      take: 4,
    });
    expect(seats).toHaveLength(4);
    if (seats.length < 4) return;

    const successfulOrder = await createOrderForSeat(seats[0], 1, true);
    const repeatedOrder = await createCheckoutPaymentOrder({
      userId: internalUserId,
      holdId: acquired[0].holdId,
      idempotencyKey: "payment_order_" + suffix + "_1",
      foodItems: [
        { foodItemId: "food-cinema-marina-popcorn-small", quantity: 1 },
      ],
      couponCode: "WELCOME-DEMO",
    });
    expect(repeatedOrder.paymentId).toBe(successfulOrder.paymentId);
    expect(repeatedOrder.replayed).toBe(true);
    const successfulPayment = await prisma.payment.findUniqueOrThrow({
      where: { id: successfulOrder.paymentId },
    });
    const captureEntity = {
      id: "pay_success_" + suffix,
      order_id: successfulOrder.orderId,
      amount: Number(successfulOrder.amountMinor),
      currency: successfulOrder.currency,
    };
    const success = await webhook(
      "payment.captured",
      captureEntity,
      webhookEventIds[0],
    );
    expect(success.result).toBe("confirmed");
    expect(
      (await webhook("payment.captured", captureEntity, webhookEventIds[0]))
        .duplicate,
    ).toBe(true);
    const confirmed = await prisma.booking.findUniqueOrThrow({
      where: { seatHoldId: acquired[0].holdId },
      include: { items: { include: { ticket: true } } },
    });
    expect(confirmed.status).toBe("CONFIRMED");
    expect(confirmed.items[0]?.ticket?.ticketCode).toMatch(/^CV-/);
    expect(
      (
        await prisma.showtimeSeat.findUniqueOrThrow({
          where: { showtimeId_seatId: seats[0] },
        })
      ).status,
    ).toBe("BOOKED");
    expect(
      (
        await prisma.payment.findUniqueOrThrow({
          where: { id: successfulPayment.id },
        })
      ).status,
    ).toBe("CAPTURED");

    const failedOrder = await createOrderForSeat(seats[1], 2);
    const failedEntity = {
      id: "pay_failed_" + suffix,
      order_id: failedOrder.orderId,
      amount: Number(failedOrder.amountMinor),
      currency: failedOrder.currency,
    };
    await webhook("payment.failed", failedEntity, webhookEventIds[1]);
    const failedPayment = await prisma.payment.findUniqueOrThrow({
      where: { id: failedOrder.paymentId },
    });
    expect(failedPayment.status).toBe("FAILED");
    const pendingBooking = await prisma.booking.findUniqueOrThrow({
      where: { seatHoldId: acquired[1].holdId },
    });
    expect(pendingBooking.status).toBe("PENDING_PAYMENT");

    const lateOrder = await createOrderForSeat(seats[2], 3);
    await prisma.seatHold.update({
      where: { id: acquired[2].holdId },
      data: {
        createdAt: new Date(Date.now() - 120_000),
        expiresAt: new Date(Date.now() - 1000),
      },
    });
    await prisma.booking.updateMany({
      where: { seatHoldId: acquired[2].holdId },
      data: { paymentExpiresAt: new Date(Date.now() - 1000) },
    });
    expect(await expireSeatHold(acquired[2].holdId)).toBe(true);
    const lateEntity = {
      id: "pay_late_" + suffix,
      order_id: lateOrder.orderId,
      amount: Number(lateOrder.amountMinor),
      currency: lateOrder.currency,
    };
    const late = await webhook(
      "payment.captured",
      lateEntity,
      webhookEventIds[2],
    );
    expect(late.result).toBe("refunded");
    const latePayment = await prisma.payment.findUniqueOrThrow({
      where: { id: lateOrder.paymentId },
      include: { refunds: true },
    });
    expect(latePayment.status).toBe("CAPTURED");
    expect(latePayment.refunds[0]?.status).toBe("PENDING");
    expect(
      (
        await prisma.booking.findUniqueOrThrow({
          where: { seatHoldId: acquired[2].holdId },
        })
      ).status,
    ).toBe("EXPIRED");

    delete process.env.RAZORPAY_KEY_ID;
    delete process.env.RAZORPAY_KEY_SECRET;
    delete process.env.RAZORPAY_WEBHOOK_SECRET;
    const demoOrder = await createOrderForSeat(seats[3], 4);
    expect(demoOrder.provider).toBe("DEMO");
    expect(demoOrder.orderId).toBeNull();
    expect(
      (await completeDemoPayment(internalUserId, demoOrder.paymentId)).result,
    ).toBe("confirmed");
    expect(
      (
        await prisma.booking.findUniqueOrThrow({
          where: { seatHoldId: acquired[3].holdId },
        })
      ).status,
    ).toBe("CONFIRMED");
    const demoBooking = await prisma.booking.findUniqueOrThrow({
      where: { seatHoldId: acquired[3].holdId },
      include: { items: { include: { ticket: true } } },
    });
    const issuedTicket = demoBooking.items[0]?.ticket;
    expect(issuedTicket).toBeTruthy();
    if (!issuedTicket) return;
    expect(
      await getTicketForOwner(internalUserId, issuedTicket.id),
    ).toMatchObject({ id: issuedTicket.id });
    expect(
      await getTicketForOwner("another-internal-user", issuedTicket.id),
    ).toBeNull();
    const pdfData = await getTicketPdfData(internalUserId, issuedTicket.id);
    const pdf = await createTicketPdf(pdfData);
    expect(new TextDecoder().decode(pdf.slice(0, 8))).toBe("%PDF-1.7");
    const admin = await prisma.user.create({
      data: {
        clerkUserId: "user_ticket_admin_" + suffix,
        email: "ticket-admin-" + suffix + "@example.test",
        role: "ADMIN",
      },
    });
    adminUserId = admin.id;
    expect(
      (await validateTicketForAdmission(pdfData.qrToken, admin.id)).status,
    ).toBe("VALIDATED");
    await expect(
      validateTicketForAdmission(pdfData.qrToken, admin.id),
    ).rejects.toMatchObject({ status: 409 });
    await expect(
      cancelBooking("another-internal-user", demoBooking.id),
    ).rejects.toMatchObject({ status: 404 });
    const cancellation = await cancelBooking(internalUserId, demoBooking.id);
    expect(cancellation.refund?.status).toBe("PROCESSED");
    expect(
      (
        await prisma.booking.findUniqueOrThrow({
          where: { id: demoBooking.id },
        })
      ).status,
    ).toBe("CANCELLED");
    expect(
      (
        await prisma.showtimeSeat.findUniqueOrThrow({
          where: { showtimeId_seatId: seats[3] },
        })
      ).status,
    ).toBe("AVAILABLE");
  });
});
