export type CheckoutCoupon = {
  discountType: "FIXED_AMOUNT" | "PERCENTAGE";
  amountOffMinor: bigint | null;
  percentageBasisPoints: number | null;
};

export type CheckoutTotals = {
  subtotalMinor: bigint;
  discountMinor: bigint;
  serviceFeeMinor: bigint;
  taxMinor: bigint;
  totalMinor: bigint;
};

export function calculateCheckoutTotals(input: {
  ticketSubtotalMinor: bigint;
  foodSubtotalMinor: bigint;
  serviceFeeMinor: bigint;
  taxBasisPoints: number;
  coupon?: CheckoutCoupon | null;
}): CheckoutTotals {
  if (
    input.ticketSubtotalMinor < 0n ||
    input.foodSubtotalMinor < 0n ||
    input.serviceFeeMinor < 0n ||
    !Number.isSafeInteger(input.taxBasisPoints) ||
    input.taxBasisPoints < 0 ||
    input.taxBasisPoints > 10000
  ) {
    throw new Error("Checkout amounts are invalid.");
  }
  const subtotalMinor = input.ticketSubtotalMinor + input.foodSubtotalMinor;
  let discountMinor = 0n;
  if (input.coupon?.discountType === "FIXED_AMOUNT") {
    discountMinor = input.coupon.amountOffMinor ?? 0n;
  } else if (input.coupon?.discountType === "PERCENTAGE") {
    const basisPoints = input.coupon.percentageBasisPoints ?? 0;
    if (
      !Number.isSafeInteger(basisPoints) ||
      basisPoints < 0 ||
      basisPoints > 10000
    ) {
      throw new Error("Coupon discount is invalid.");
    }
    discountMinor = (subtotalMinor * BigInt(basisPoints)) / 10000n;
  }
  if (discountMinor > subtotalMinor) discountMinor = subtotalMinor;
  const taxableMinor = subtotalMinor - discountMinor + input.serviceFeeMinor;
  const taxMinor = (taxableMinor * BigInt(input.taxBasisPoints)) / 10000n;
  return {
    subtotalMinor,
    discountMinor,
    serviceFeeMinor: input.serviceFeeMinor,
    taxMinor,
    totalMinor: taxableMinor + taxMinor,
  };
}

export function parseCheckoutConfig(
  env: {
    CHECKOUT_CONVENIENCE_FEE_MINOR?: string;
    CHECKOUT_TAX_BPS?: string;
  } = {
    CHECKOUT_CONVENIENCE_FEE_MINOR: process.env.CHECKOUT_CONVENIENCE_FEE_MINOR,
    CHECKOUT_TAX_BPS: process.env.CHECKOUT_TAX_BPS,
  },
) {
  const fee = Number(env.CHECKOUT_CONVENIENCE_FEE_MINOR ?? "0");
  const tax = Number(env.CHECKOUT_TAX_BPS ?? "0");
  if (!Number.isSafeInteger(fee) || fee < 0)
    throw new Error("Checkout service fee configuration is invalid.");
  if (!Number.isSafeInteger(tax) || tax < 0 || tax > 10000)
    throw new Error("Checkout tax configuration is invalid.");
  return { serviceFeeMinor: BigInt(fee), taxBasisPoints: tax };
}
