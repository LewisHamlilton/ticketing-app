import "dotenv/config";
import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  calculateCheckoutTotals,
  parseCheckoutConfig,
} from "@/features/booking/lib/checkout-pricing";
import { createCheckoutPaymentOrder } from "@/server/services/checkout";
import { verifyHmacSha256 } from "@/server/services/payments";

describe("checkout pricing", () => {
  it("calculates food, coupon, convenience fee, and percentage tax in integer minor units", () => {
    const totals = calculateCheckoutTotals({
      ticketSubtotalMinor: 5000n,
      foodSubtotalMinor: 1200n,
      serviceFeeMinor: 100n,
      taxBasisPoints: 900,
      coupon: {
        discountType: "PERCENTAGE",
        amountOffMinor: null,
        percentageBasisPoints: 1000,
      },
    });
    expect(totals).toEqual({
      subtotalMinor: 6200n,
      discountMinor: 620n,
      serviceFeeMinor: 100n,
      taxMinor: 511n,
      totalMinor: 6191n,
    });
  });

  it("caps fixed discounts at the subtotal and rejects invalid tax settings", () => {
    const totals = calculateCheckoutTotals({
      ticketSubtotalMinor: 400n,
      foodSubtotalMinor: 0n,
      serviceFeeMinor: 25n,
      taxBasisPoints: 0,
      coupon: {
        discountType: "FIXED_AMOUNT",
        amountOffMinor: 900n,
        percentageBasisPoints: null,
      },
    });
    expect(totals.discountMinor).toBe(400n);
    expect(totals.totalMinor).toBe(25n);
    expect(() =>
      calculateCheckoutTotals({
        ticketSubtotalMinor: 1n,
        foodSubtotalMinor: 0n,
        serviceFeeMinor: 0n,
        taxBasisPoints: 10001,
      }),
    ).toThrow();
  });

  it("parses fee and tax configuration without trusting invalid values", () => {
    expect(
      parseCheckoutConfig({
        CHECKOUT_CONVENIENCE_FEE_MINOR: "125",
        CHECKOUT_TAX_BPS: "900",
      }),
    ).toEqual({ serviceFeeMinor: 125n, taxBasisPoints: 900 });
    expect(() => parseCheckoutConfig({ CHECKOUT_TAX_BPS: "NaN" })).toThrow();
  });
});

describe("Razorpay signature verification", () => {
  it("accepts the correct SHA-256 HMAC and rejects tampering", () => {
    const payload = "order_test_1|pay_test_1";
    const secret = "local_test_secret";
    const signature = createHmac("sha256", secret)
      .update(payload)
      .digest("hex");
    expect(verifyHmacSha256(payload, signature, secret)).toBe(true);
    expect(verifyHmacSha256(payload + "x", signature, secret)).toBe(false);
    expect(verifyHmacSha256(payload, "not-a-signature", secret)).toBe(false);
  });

  it("fails closed when only part of Razorpay configuration is present", async () => {
    const previous = {
      keyId: process.env.RAZORPAY_KEY_ID,
      keySecret: process.env.RAZORPAY_KEY_SECRET,
      webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET,
    };
    process.env.RAZORPAY_KEY_ID = "rzp_test_partial";
    delete process.env.RAZORPAY_KEY_SECRET;
    delete process.env.RAZORPAY_WEBHOOK_SECRET;
    try {
      await expect(
        createCheckoutPaymentOrder({
          userId: "user-test",
          holdId: "hold-test",
          idempotencyKey: "partial_config_test",
          foodItems: [],
        }),
      ).rejects.toThrow("configuration is incomplete");
    } finally {
      if (previous.keyId === undefined) delete process.env.RAZORPAY_KEY_ID;
      else process.env.RAZORPAY_KEY_ID = previous.keyId;
      if (previous.keySecret === undefined)
        delete process.env.RAZORPAY_KEY_SECRET;
      else process.env.RAZORPAY_KEY_SECRET = previous.keySecret;
      if (previous.webhookSecret === undefined)
        delete process.env.RAZORPAY_WEBHOOK_SECRET;
      else process.env.RAZORPAY_WEBHOOK_SECRET = previous.webhookSecret;
    }
  });
});
