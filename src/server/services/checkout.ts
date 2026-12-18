import { randomBytes } from "node:crypto";
import { Prisma, type PrismaClient } from "@/generated/prisma/client";
import {
  calculateCheckoutTotals,
  parseCheckoutConfig,
} from "@/features/booking/lib/checkout-pricing";
import { prisma } from "@/server/db/client";
import { confirmHeldBooking } from "@/server/services/seat-holds";
import { assertTicketQrConfiguration } from "@/server/services/ticket-qr";

type Db = Prisma.TransactionClient | PrismaClient;
export type FoodSelection = { foodItemId: string; quantity: number };
export class CheckoutError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
    this.name = "CheckoutError";
  }
}

function normalizeFoodItems(items: FoodSelection[]) {
  if (
    items.length > 12 ||
    new Set(items.map((item) => item.foodItemId)).size !== items.length ||
    items.some(
      (item) =>
        !Number.isSafeInteger(item.quantity) ||
        item.quantity < 1 ||
        item.quantity > 20,
    )
  ) {
    throw new CheckoutError("Select valid food items and quantities.", 400);
  }
  if (items.reduce((sum, item) => sum + item.quantity, 0) > 30)
    throw new CheckoutError("Food quantity is over the checkout limit.", 400);
  return [...items].sort((a, b) => a.foodItemId.localeCompare(b.foodItemId));
}

async function quoteInDb(
  db: Db,
  input: {
    holdId: string;
    userId: string;
    foodItems: FoodSelection[];
    couponCode?: string | null;
  },
) {
  const now = new Date();
  const hold = await db.seatHold.findUnique({
    where: { id: input.holdId },
    include: {
      seats: { include: { seat: true } },
      booking: { select: { id: true, couponId: true, status: true } },
      showtime: {
        include: {
          auditorium: { include: { cinema: true, eventVenue: true } },
        },
      },
    },
  });
  if (!hold || hold.userId !== input.userId)
    throw new CheckoutError("Seat hold was not found.", 404);
  if (
    hold.status !== "ACTIVE" ||
    hold.expiresAt <= now ||
    (hold.booking && hold.booking.status !== "PENDING_PAYMENT")
  ) {
    throw new CheckoutError(
      "Your seat hold expired. Return to the seat map and select seats again.",
      409,
    );
  }
  if (
    !hold.seats.length ||
    hold.seats.some((seat) => seat.status !== "HELD" || seat.holdId !== hold.id)
  ) {
    throw new CheckoutError("Some held seats are no longer available.", 409);
  }
  const foodItems = normalizeFoodItems(input.foodItems);
  const foodRows = foodItems.length
    ? await db.foodItem.findMany({
        where: {
          id: { in: foodItems.map((item) => item.foodItemId) },
          cinemaId: hold.showtime.auditorium.cinemaId ?? "",
          isAvailable: true,
        },
        select: { id: true, name: true, priceMinor: true, currency: true },
      })
    : [];
  if (
    foodRows.length !== foodItems.length ||
    foodRows.some((item) => item.currency !== hold.showtime.currency)
  ) {
    throw new CheckoutError(
      "Some concession items are no longer available for this cinema.",
      409,
    );
  }
  const foodLines = foodItems.map((selection) => {
    const item = foodRows.find((row) => row.id === selection.foodItemId)!;
    return { ...selection, name: item.name, unitPriceMinor: item.priceMinor };
  });
  const ticketSubtotalMinor = hold.seats.reduce(
    (sum, seat) => sum + seat.priceMinor,
    0n,
  );
  const foodSubtotalMinor = foodLines.reduce(
    (sum, item) => sum + item.unitPriceMinor * BigInt(item.quantity),
    0n,
  );
  const code = input.couponCode?.trim().toUpperCase() || null;
  let coupon = null;
  if (code) {
    coupon = await db.coupon.findUnique({ where: { code } });
    if (
      !coupon ||
      !coupon.isActive ||
      coupon.startsAt > now ||
      coupon.endsAt <= now ||
      (coupon.currency && coupon.currency !== hold.showtime.currency)
    ) {
      throw new CheckoutError(
        "That coupon is invalid or no longer active.",
        400,
      );
    }
    const alreadyReserved = hold.booking?.couponId === coupon.id;
    if (
      !alreadyReserved &&
      coupon.maxRedemptions !== null &&
      coupon.redeemedCount >= coupon.maxRedemptions
    ) {
      throw new CheckoutError(
        "That coupon has reached its redemption limit.",
        409,
      );
    }
  }
  const config = parseCheckoutConfig();
  const totals = calculateCheckoutTotals({
    ticketSubtotalMinor,
    foodSubtotalMinor,
    serviceFeeMinor: config.serviceFeeMinor,
    taxBasisPoints: config.taxBasisPoints,
    coupon,
  });
  return {
    hold: {
      id: hold.id,
      expiresAt: hold.expiresAt,
      seatIds: hold.seats.map((seat) => seat.seatId),
      seatCodes: hold.seats.map((seat) => seat.seat.code),
    },
    showtime: {
      id: hold.showtimeId,
      currency: hold.showtime.currency,
      startsAt: hold.showtime.startsAt,
      cinemaName: hold.showtime.auditorium.cinema?.name ?? "Cinema",
    },
    foodItems: foodLines,
    coupon: coupon ? { code: coupon.code, id: coupon.id } : null,
    ...totals,
    taxBasisPoints: config.taxBasisPoints,
  };
}

export async function getCheckoutQuote(input: {
  holdId: string;
  userId: string;
  foodItems: FoodSelection[];
  couponCode?: string | null;
}) {
  return quoteInDb(prisma, input);
}

export async function getCheckoutPageData(holdId: string, userId: string) {
  const hold = await prisma.seatHold.findUnique({
    where: { id: holdId },
    include: {
      seats: { include: { seat: { include: { row: true, category: true } } } },
      booking: { select: { status: true, couponId: true } },
      showtime: {
        include: {
          movie: { select: { title: true } },
          event: { select: { title: true } },
          auditorium: { include: { cinema: true, eventVenue: true } },
        },
      },
    },
  });
  if (
    !hold ||
    hold.userId !== userId ||
    hold.status !== "ACTIVE" ||
    hold.expiresAt <= new Date()
  )
    return null;
  const cinemaId = hold.showtime.auditorium.cinemaId;
  if (!cinemaId) return null;
  const menu = await prisma.foodItem.findMany({
    where: { cinemaId, isAvailable: true },
    orderBy: [{ sku: "asc" }],
    select: {
      id: true,
      name: true,
      description: true,
      priceMinor: true,
      currency: true,
      sku: true,
    },
  });
  const config = parseCheckoutConfig();
  return {
    hold: {
      id: hold.id,
      expiresAt: hold.expiresAt.toISOString(),
      seats: hold.seats.map((seat) => ({
        id: seat.seatId,
        code: seat.seat.code,
        row: seat.seat.row.label,
        category: seat.seat.category.name,
        priceMinor: seat.priceMinor.toString(),
      })),
    },
    showtime: {
      id: hold.showtimeId,
      currency: hold.showtime.currency,
      title:
        hold.showtime.movie?.title ??
        hold.showtime.event?.title ??
        "Cinema event",
      cinemaName:
        hold.showtime.auditorium.cinema?.name ??
        hold.showtime.auditorium.eventVenue?.name ??
        "Venue",
      startsAt: hold.showtime.startsAt.toISOString(),
    },
    foodMenu: menu.map((item) => ({
      ...item,
      priceMinor: item.priceMinor.toString(),
    })),
    config: {
      serviceFeeMinor: config.serviceFeeMinor.toString(),
      taxBasisPoints: config.taxBasisPoints,
    },
  };
}

function paymentConfiguration() {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();
  const configuredCount = [keyId, keySecret, webhookSecret].filter(
    Boolean,
  ).length;
  if (configuredCount > 0 && configuredCount < 3)
    throw new CheckoutError(
      "Razorpay test configuration is incomplete. Configure all three credentials or clear them to use the labelled demo adapter.",
      503,
    );
  if (keyId && !keyId.startsWith("rzp_test_"))
    throw new CheckoutError(
      "Only Razorpay test-mode keys are accepted by this phase.",
      503,
    );
  if (!keyId || !keySecret || !webhookSecret)
    return { provider: "DEMO" as const };
  return { provider: "RAZORPAY" as const, keyId, keySecret };
}

async function callRazorpay(
  path: string,
  body: unknown,
  keyId: string,
  keySecret: string,
) {
  const response = await fetch("https://api.razorpay.com/v1" + path, {
    method: "POST",
    headers: {
      Authorization:
        "Basic " + Buffer.from(keyId + ":" + keySecret).toString("base64"),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
    cache: "no-store",
  });
  if (!response.ok)
    throw new CheckoutError(
      "Razorpay test order could not be created. Retry before the seat hold expires.",
      502,
    );
  return response.json() as Promise<{
    id: string;
    amount: number;
    currency: string;
  }>;
}

export async function createCheckoutPaymentOrder(input: {
  userId: string;
  holdId: string;
  idempotencyKey: string;
  foodItems: FoodSelection[];
  couponCode?: string | null;
}) {
  const providerConfig = paymentConfiguration();
  try {
    assertTicketQrConfiguration();
  } catch {
    throw new CheckoutError(
      "Secure ticket issuance is not configured. Please retry after the service is restarted or contact support.",
      503,
    );
  }
  if (!/^[A-Za-z0-9._:-]{8,100}$/.test(input.idempotencyKey))
    throw new CheckoutError(
      "A valid payment idempotency key is required.",
      400,
    );
  const paymentKey = input.userId + ":" + input.idempotencyKey;
  const existing = await prisma.payment.findUnique({
    where: { idempotencyKey: paymentKey },
    include: { booking: { select: { userId: true, seatHoldId: true } } },
  });
  if (existing) {
    if (
      existing.booking.userId !== input.userId ||
      existing.booking.seatHoldId !== input.holdId
    )
      throw new CheckoutError(
        "That payment request key is already in use.",
        409,
      );
    if (existing.status === "FAILED")
      throw new CheckoutError(
        "That payment attempt failed. Start a new payment attempt.",
        409,
      );
    if (existing.provider === "RAZORPAY" && !existing.providerOrderId)
      throw new CheckoutError(
        "Payment order is still being prepared. Retry shortly.",
        409,
      );
    return {
      paymentId: existing.id,
      provider: existing.provider,
      orderId: existing.providerOrderId,
      amountMinor: existing.amountMinor.toString(),
      currency: existing.currency,
      keyId:
        providerConfig.provider === "RAZORPAY" ? providerConfig.keyId : null,
      replayed: true,
    };
  }
  await confirmHeldBooking(
    input.holdId,
    input.userId,
    "checkout_" + input.holdId,
  );

  const draft = await prisma.$transaction(
    async (tx) => {
      const holdToLock = await tx.seatHold.findUnique({
        where: { id: input.holdId },
        select: { showtimeId: true, seats: { select: { seatId: true } } },
      });
      if (!holdToLock) throw new CheckoutError("Seat hold was not found.", 404);
      for (const seatId of holdToLock.seats.map((seat) => seat.seatId).sort()) {
        await tx.$queryRawUnsafe(
          'SELECT "seatId" FROM "ShowtimeSeat" WHERE "showtimeId" = $1 AND "seatId" = $2 FOR UPDATE',
          holdToLock.showtimeId,
          seatId,
        );
      }
      const quote = await quoteInDb(tx, input);
      const booking = await tx.booking.findFirst({
        where: { seatHoldId: input.holdId, userId: input.userId },
        include: { foodOrders: { include: { items: true } } },
      });
      if (!booking || booking.status !== "PENDING_PAYMENT")
        throw new CheckoutError("Checkout booking is unavailable.", 409);
      const activeAttempt = await tx.payment.findFirst({
        where: {
          bookingId: booking.id,
          status: { in: ["CREATED", "AUTHORIZED"] },
        },
      });
      if (activeAttempt)
        throw new CheckoutError(
          "A payment attempt is already in progress.",
          409,
        );
      const coupon = quote.coupon
        ? await tx.coupon.findUniqueOrThrow({ where: { id: quote.coupon.id } })
        : null;
      if (coupon && booking.couponId !== coupon.id) {
        if (coupon.maxRedemptions !== null) {
          const reserved = await tx.coupon.updateMany({
            where: {
              id: coupon.id,
              isActive: true,
              redeemedCount: { lt: coupon.maxRedemptions },
            },
            data: { redeemedCount: { increment: 1 } },
          });
          if (reserved.count !== 1)
            throw new CheckoutError(
              "That coupon has reached its redemption limit.",
              409,
            );
        } else {
          await tx.coupon.update({
            where: { id: coupon.id },
            data: { redeemedCount: { increment: 1 } },
          });
        }
      }
      if (booking.couponId && booking.couponId !== coupon?.id) {
        await tx.coupon.updateMany({
          where: { id: booking.couponId, redeemedCount: { gt: 0 } },
          data: { redeemedCount: { decrement: 1 } },
        });
      }
      await tx.booking.update({
        where: { id: booking.id },
        data: {
          couponId: coupon?.id ?? null,
          subtotalMinor: quote.subtotalMinor,
          discountMinor: quote.discountMinor,
          serviceFeeMinor: quote.serviceFeeMinor,
          taxMinor: quote.taxMinor,
          totalMinor: quote.totalMinor,
        },
      });
      const foodOrder = booking.foodOrders[0];
      if (quote.foodItems.length) {
        const orderData = {
          status: "AWAITING_PAYMENT" as const,
          subtotalMinor: quote.foodItems.reduce(
            (sum, item) => sum + item.unitPriceMinor * BigInt(item.quantity),
            0n,
          ),
        };
        if (!foodOrder) {
          await tx.foodOrder.create({
            data: {
              orderReference:
                "FO" + randomBytes(6).toString("hex").toUpperCase(),
              userId: input.userId,
              cinemaId: (
                await tx.showtime.findUniqueOrThrow({
                  where: { id: quote.showtime.id },
                  select: { auditorium: { select: { cinemaId: true } } },
                })
              ).auditorium.cinemaId!,
              showtimeId: quote.showtime.id,
              bookingId: booking.id,
              status: orderData.status,
              subtotalMinor: orderData.subtotalMinor,
              currency: quote.showtime.currency,
              pickupCode: randomBytes(4).toString("hex").toUpperCase(),
              items: {
                create: quote.foodItems.map((item) => ({
                  foodItemId: item.foodItemId,
                  quantity: item.quantity,
                  unitPriceMinor: item.unitPriceMinor,
                  nameSnapshot: item.name,
                })),
              },
            },
          });
        } else {
          await tx.foodOrderItem.deleteMany({
            where: { foodOrderId: foodOrder.id },
          });
          await tx.foodOrder.update({
            where: { id: foodOrder.id },
            data: {
              ...orderData,
              items: {
                create: quote.foodItems.map((item) => ({
                  foodItemId: item.foodItemId,
                  quantity: item.quantity,
                  unitPriceMinor: item.unitPriceMinor,
                  nameSnapshot: item.name,
                })),
              },
            },
          });
        }
      } else if (foodOrder) {
        await tx.foodOrderItem.deleteMany({
          where: { foodOrderId: foodOrder.id },
        });
        await tx.foodOrder.update({
          where: { id: foodOrder.id },
          data: { status: "CANCELLED", subtotalMinor: 0n },
        });
      }
      const payment = await tx.payment.create({
        data: {
          bookingId: booking.id,
          provider: providerConfig.provider,
          amountMinor: quote.totalMinor,
          currency: quote.showtime.currency,
          idempotencyKey: paymentKey,
        },
      });
      return { payment, bookingReference: booking.bookingReference };
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      maxWait: 5000,
      timeout: 15000,
    },
  );

  if (draft.payment.provider === "DEMO") {
    return {
      paymentId: draft.payment.id,
      provider: "DEMO" as const,
      orderId: null,
      amountMinor: draft.payment.amountMinor.toString(),
      currency: draft.payment.currency,
      keyId: null,
      replayed: false,
    };
  }
  if (providerConfig.provider !== "RAZORPAY") {
    throw new CheckoutError("Razorpay test configuration is unavailable.", 503);
  }
  if (!Number.isSafeInteger(Number(draft.payment.amountMinor))) {
    await prisma.payment.update({
      where: { id: draft.payment.id },
      data: { status: "FAILED" },
    });
    throw new CheckoutError(
      "Payment amount exceeds the supported checkout limit.",
      400,
    );
  }
  try {
    const order = await callRazorpay(
      "/orders",
      {
        amount: Number(draft.payment.amountMinor),
        currency: draft.payment.currency,
        receipt: draft.payment.id,
        notes: { bookingReference: draft.bookingReference },
      },
      providerConfig.keyId,
      providerConfig.keySecret,
    );
    if (
      order.amount !== Number(draft.payment.amountMinor) ||
      order.currency !== draft.payment.currency
    ) {
      await prisma.payment.update({
        where: { id: draft.payment.id },
        data: { status: "FAILED" },
      });
      throw new CheckoutError(
        "Payment provider order did not match the server total.",
        502,
      );
    }
    const saved = await prisma.payment.update({
      where: { id: draft.payment.id },
      data: { providerOrderId: order.id },
    });
    return {
      paymentId: saved.id,
      provider: "RAZORPAY" as const,
      orderId: order.id,
      amountMinor: saved.amountMinor.toString(),
      currency: saved.currency,
      keyId: providerConfig.keyId,
      replayed: false,
    };
  } catch (error) {
    await prisma.payment.update({
      where: { id: draft.payment.id },
      data: { status: "FAILED" },
    });
    if (error instanceof CheckoutError) throw error;
    throw new CheckoutError(
      "Payment service is unavailable. Your seat hold remains active until its timer expires.",
      502,
    );
  }
}
