"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Minus, Plus } from "lucide-react";

type CheckoutData = NonNullable<
  Awaited<
    ReturnType<typeof import("@/server/services/checkout").getCheckoutPageData>
  >
>;
type Quote = {
  totals: {
    subtotalMinor: string;
    discountMinor: string;
    serviceFeeMinor: string;
    taxMinor: string;
    totalMinor: string;
    currency: string;
    taxBasisPoints: number;
  };
  coupon: { code: string; id: string } | null;
};
type PaymentOrder = {
  paymentId: string;
  provider: "DEMO" | "RAZORPAY";
  orderId: string | null;
  amountMinor: string;
  currency: string;
  keyId: string | null;
};
type RazorpayResult = {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
};

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (
        event: string,
        callback: (event: { error?: { description?: string } }) => void,
      ) => void;
    };
  }
}

function money(amountMinor: string | bigint, currency: string) {
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(Number(amountMinor) / 100);
}

async function loadRazorpay() {
  if (window.Razorpay) return;
  await new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]',
    );
    const script = existing ?? document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve();
    script.onerror = () =>
      reject(new Error("Razorpay Checkout could not be loaded."));
    if (!existing) document.body.appendChild(script);
  });
  if (!window.Razorpay) throw new Error("Razorpay Checkout is unavailable.");
}

export function CheckoutWizard({ data }: { data: CheckoutData }) {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [couponCode, setCouponCode] = useState("");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [paymentOrder, setPaymentOrder] = useState<PaymentOrder | null>(null);
  const [seconds, setSeconds] = useState(0);
  const [busy, setBusy] = useState(false);
  const [checkoutClosed, setCheckoutClosed] = useState(false);
  const [error, setError] = useState("");
  const requestKey = useRef("");

  useEffect(() => {
    const tick = () =>
      setSeconds(
        Math.max(
          0,
          Math.ceil(
            (new Date(data.hold.expiresAt).getTime() - Date.now()) / 1000,
          ),
        ),
      );
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [data.hold.expiresAt]);

  const foodItems = useMemo(
    () =>
      Object.entries(quantities)
        .filter(([, quantity]) => quantity > 0)
        .map(([foodItemId, quantity]) => ({ foodItemId, quantity })),
    [quantities],
  );
  const foodSubtotal = foodItems.reduce((subtotal, selection) => {
    const item = data.foodMenu.find(
      (entry) => entry.id === selection.foodItemId,
    );
    return (
      subtotal + BigInt(item?.priceMinor ?? "0") * BigInt(selection.quantity)
    );
  }, 0n);
  const ticketSubtotal = data.hold.seats.reduce(
    (sum, seat) => sum + BigInt(seat.priceMinor),
    0n,
  );

  async function fetchQuote() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/checkout/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          holdId: data.hold.id,
          foodItems,
          couponCode: couponCode.trim() || null,
        }),
        cache: "no-store",
      });
      const result = (await response.json()) as Quote & { error?: string };
      if (!response.ok)
        throw new Error(
          result.error ?? "Checkout total could not be calculated.",
        );
      setQuote(result);
      return true;
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Checkout total could not be calculated.",
      );
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function openRazorpayCheckout(order: PaymentOrder) {
    if (!order.orderId || !order.keyId)
      throw new Error("Razorpay order details are incomplete.");
    await loadRazorpay();
    const checkout = new window.Razorpay!({
      key: order.keyId,
      amount: Number(order.amountMinor),
      currency: order.currency,
      name: "CineView 3D",
      description: "Cinema tickets and concessions",
      order_id: order.orderId,
      theme: { color: "#ed3b43" },
      handler: async (providerResult: RazorpayResult) => {
        setCheckoutClosed(true);
        setBusy(true);
        try {
          const verified = await fetch("/api/payments/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              paymentId: order.paymentId,
              ...providerResult,
            }),
          });
          const responseBody = (await verified.json()) as {
            result?: string;
            error?: string;
          };
          if (!verified.ok || responseBody.result !== "confirmed")
            throw new Error(
              responseBody.error ?? "Payment is not confirmed yet.",
            );
          router.replace(
            "/booking/confirmation?paymentId=" +
              encodeURIComponent(order.paymentId),
          );
        } catch (cause) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Payment verification is pending.",
          );
          requestKey.current = crypto.randomUUID();
        } finally {
          setBusy(false);
        }
      },
      modal: {
        ondismiss: () => {
          setCheckoutClosed(true);
          setBusy(false);
          setError(
            "Checkout was closed. Reopen this payment order or return to the price review while your hold is active.",
          );
        },
      },
    });
    checkout.on("payment.failed", () => {
      setCheckoutClosed(true);
      setError(
        "Payment failed. Your seats remain held until the countdown expires; you can return to price review to retry.",
      );
      requestKey.current = crypto.randomUUID();
    });
    setCheckoutClosed(false);
    checkout.open();
  }

  async function createOrder() {
    setBusy(true);
    setError("");
    try {
      if (!requestKey.current) requestKey.current = crypto.randomUUID();
      const response = await fetch("/api/checkout/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          holdId: data.hold.id,
          foodItems,
          couponCode: couponCode.trim() || null,
          idempotencyKey: requestKey.current,
        }),
      });
      const result = (await response.json()) as PaymentOrder & {
        error?: string;
      };
      if (!response.ok)
        throw new Error(result.error ?? "Payment order could not be created.");
      setPaymentOrder(result);
      setStep(5);
      if (result.provider === "RAZORPAY") await openRazorpayCheckout(result);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Payment order could not be created.",
      );
      requestKey.current = crypto.randomUUID();
    } finally {
      setBusy(false);
    }
  }

  async function completeDemoPayment() {
    if (!paymentOrder) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/payments/demo/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentId: paymentOrder.paymentId }),
      });
      const result = (await response.json()) as {
        result?: string;
        error?: string;
      };
      if (!response.ok || result.result !== "confirmed")
        throw new Error(result.error ?? "Demo payment could not be completed.");
      router.replace(
        "/booking/confirmation?paymentId=" +
          encodeURIComponent(paymentOrder.paymentId),
      );
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Demo payment could not be completed.",
      );
    } finally {
      setBusy(false);
    }
  }

  const steps = [
    "Seats",
    "Food & drinks",
    "Coupon",
    "Review",
    "Payment",
    "Confirmed",
  ];
  return (
    <section className="mx-auto max-w-4xl px-5 py-10 text-white sm:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[10px] font-semibold tracking-[.2em] text-[#f36c71] uppercase">
            Secure checkout
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">
            Complete your booking
          </h1>
          <p className="mt-2 text-sm text-white/55">
            {data.showtime.title} · {data.showtime.cinemaName}
          </p>
        </div>
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${seconds < 60 ? "border-amber-300/40 text-amber-100" : "border-white/10 text-white/80"}`}
          role="timer"
          aria-live="polite"
        >
          Seats held for{" "}
          <strong>
            {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
          </strong>
        </div>
      </div>
      <ol
        className="mt-8 grid grid-cols-3 gap-2 sm:grid-cols-6"
        aria-label="Checkout progress"
      >
        {steps.map((label, index) => (
          <li
            key={label}
            aria-current={step === index + 1 ? "step" : undefined}
            className={`rounded-lg px-2 py-2 text-center text-xs ${step === index + 1 ? "bg-[#ed3b43] text-white" : step > index + 1 ? "bg-emerald-400/10 text-emerald-200" : "bg-white/[.04] text-white/45"}`}
          >
            {step > index + 1 ? (
              <Check aria-hidden="true" className="mx-auto size-4" />
            ) : null}
            {label}
          </li>
        ))}
      </ol>

      <div className="mt-6 rounded-2xl border border-white/[.08] bg-[#171516] p-5 sm:p-7">
        {step === 1 && (
          <div>
            <h2 className="text-xl font-semibold">Confirm your seats</h2>
            <p className="mt-2 text-sm text-white/55">
              Your seat hold is owned by your account and expires when the
              countdown ends.
            </p>
            <ul className="mt-5 divide-y divide-white/[.08]">
              {data.hold.seats.map((seat) => (
                <li
                  key={seat.id}
                  className="flex justify-between gap-4 py-3 text-sm"
                >
                  <span>
                    Row {seat.row} · Seat {seat.code} · {seat.category}
                  </span>
                  <span>{money(seat.priceMinor, data.showtime.currency)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex justify-between border-t border-white/10 pt-4 text-sm font-semibold">
              <span>Tickets</span>
              <span>{money(ticketSubtotal, data.showtime.currency)}</span>
            </div>
          </div>
        )}

        {step === 2 && (
          <div>
            <h2 className="text-xl font-semibold">
              Add food and drinks{" "}
              <span className="text-sm font-normal text-white/45">
                Optional
              </span>
            </h2>
            <p className="mt-2 text-sm text-white/55">
              Concession prices are set by {data.showtime.cinemaName} and
              rechecked when the order is created.
            </p>
            <ul className="mt-5 divide-y divide-white/[.08]">
              {data.foodMenu.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-4"
                >
                  <div>
                    <p className="font-medium">{item.name}</p>
                    {item.description && (
                      <p className="mt-1 text-xs text-white/45">
                        {item.description}
                      </p>
                    )}
                    <p className="mt-1 text-sm text-white/55">
                      {money(item.priceMinor, item.currency)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      aria-label={"Remove one " + item.name}
                      disabled={!quantities[item.id]}
                      onClick={() =>
                        setQuantities((current) => ({
                          ...current,
                          [item.id]: Math.max(0, (current[item.id] ?? 0) - 1),
                        }))
                      }
                      className="grid size-9 place-items-center rounded-full border border-white/15 disabled:opacity-35"
                    >
                      <Minus aria-hidden="true" className="size-4" />
                    </button>
                    <span className="w-5 text-center">
                      {quantities[item.id] ?? 0}
                    </span>
                    <button
                      type="button"
                      aria-label={"Add one " + item.name}
                      onClick={() =>
                        setQuantities((current) => ({
                          ...current,
                          [item.id]: Math.min(20, (current[item.id] ?? 0) + 1),
                        }))
                      }
                      className="grid size-9 place-items-center rounded-full border border-white/15"
                    >
                      <Plus aria-hidden="true" className="size-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex justify-between border-t border-white/10 pt-4 text-sm">
              <span>Food subtotal</span>
              <span>{money(foodSubtotal, data.showtime.currency)}</span>
            </div>
          </div>
        )}

        {step === 3 && (
          <div>
            <h2 className="text-xl font-semibold">Apply a coupon</h2>
            <p className="mt-2 text-sm text-white/55">
              Discount eligibility and redemption limits are verified by the
              server.
            </p>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <label className="sr-only" htmlFor="checkout-coupon">
                Coupon code
              </label>
              <input
                id="checkout-coupon"
                value={couponCode}
                onChange={(event) =>
                  setCouponCode(event.target.value.toUpperCase())
                }
                placeholder="Enter coupon code"
                className="h-11 flex-1 rounded-xl border border-white/15 bg-black/30 px-4 text-sm outline-none focus:border-[#ed3b43]"
              />
              <button
                type="button"
                disabled={busy}
                onClick={() => void fetchQuote()}
                className="rounded-xl border border-white/15 px-5 py-2.5 text-sm font-semibold disabled:opacity-45"
              >
                {busy ? "Checking…" : "Apply coupon"}
              </button>
            </div>
            {quote?.coupon && (
              <p role="status" className="mt-3 text-sm text-emerald-200">
                {quote.coupon.code} applied.
              </p>
            )}
            {!couponCode && (
              <p className="mt-4 text-xs text-white/40">
                You can continue without a coupon.
              </p>
            )}
          </div>
        )}

        {step === 4 && (
          <div>
            <h2 className="text-xl font-semibold">Review price breakdown</h2>
            {quote ? (
              <div className="mt-5 space-y-3 text-sm">
                <div className="flex justify-between text-white/70">
                  <span>Tickets and concessions</span>
                  <span>
                    {money(quote.totals.subtotalMinor, quote.totals.currency)}
                  </span>
                </div>
                <div className="flex justify-between text-white/70">
                  <span>Coupon discount</span>
                  <span>
                    −{money(quote.totals.discountMinor, quote.totals.currency)}
                  </span>
                </div>
                <div className="flex justify-between text-white/70">
                  <span>Convenience fee</span>
                  <span>
                    {money(quote.totals.serviceFeeMinor, quote.totals.currency)}
                  </span>
                </div>
                <div className="flex justify-between text-white/70">
                  <span>
                    Tax ({(quote.totals.taxBasisPoints / 100).toFixed(2)}%)
                  </span>
                  <span>
                    {money(quote.totals.taxMinor, quote.totals.currency)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-white/10 pt-4 text-base font-semibold">
                  <span>Amount due</span>
                  <span>
                    {money(quote.totals.totalMinor, quote.totals.currency)}
                  </span>
                </div>
                <p className="text-xs text-white/40">
                  Final totals are recalculated on the server when the payment
                  order is created. The browser never supplies an amount.
                </p>
              </div>
            ) : (
              <p className="mt-3 text-sm text-white/55">
                Review will calculate your current server price.
              </p>
            )}
          </div>
        )}

        {step === 5 && (
          <div>
            <h2 className="text-xl font-semibold">Complete payment</h2>
            {paymentOrder?.provider === "DEMO" ? (
              <div className="mt-5 rounded-xl border border-amber-300/30 bg-amber-300/[.06] p-4">
                <p className="font-semibold text-amber-100">
                  Demo payment mode
                </p>
                <p className="mt-2 text-sm leading-6 text-white/60">
                  Razorpay test credentials are not configured. This simulation
                  does not charge money or collect card details.
                </p>
                <button
                  type="button"
                  disabled={busy || seconds === 0}
                  onClick={() => void completeDemoPayment()}
                  className="mt-4 rounded-full bg-[#ed3b43] px-6 py-3 text-sm font-semibold disabled:opacity-45"
                >
                  {busy
                    ? "Completing demo…"
                    : "Complete demo payment · " +
                      money(paymentOrder.amountMinor, paymentOrder.currency)}
                </button>
              </div>
            ) : (
              <div className="mt-5">
                <p className="text-sm text-white/60">
                  Razorpay test checkout opens in a secure provider window.
                  CineView never receives raw card data.
                </p>
                <p className="mt-3 text-sm font-semibold">
                  {paymentOrder &&
                    money(paymentOrder.amountMinor, paymentOrder.currency)}
                </p>
                <p role="status" className="mt-3 text-sm text-white/55">
                  {busy
                    ? "Waiting for verified payment confirmation…"
                    : "Complete payment in the Razorpay Checkout window."}
                </p>
              </div>
            )}
          </div>
        )}

        {error && (
          <p
            role="alert"
            className="mt-5 rounded-lg border border-red-400/20 bg-red-400/[.06] p-3 text-sm text-red-200"
          >
            {error}
          </p>
        )}
        {seconds === 0 && (
          <p
            role="alert"
            className="mt-5 rounded-lg border border-amber-300/20 bg-amber-300/[.05] p-3 text-sm text-amber-100"
          >
            This seat hold has expired. Return to the seat map to choose seats
            again.
          </p>
        )}
        {step < 5 && (
          <div className="mt-7 flex flex-wrap justify-between gap-3">
            <button
              type="button"
              disabled={step === 1 || busy}
              onClick={() => {
                setError("");
                setStep((current) => current - 1);
              }}
              className="inline-flex items-center gap-2 rounded-full border border-white/15 px-5 py-2.5 text-sm disabled:opacity-40"
            >
              <ArrowLeft aria-hidden="true" className="size-4" />
              Back
            </button>
            <button
              type="button"
              disabled={busy || seconds === 0}
              onClick={() => {
                if (step === 2) {
                  setStep(3);
                  return;
                }
                if (step === 3) {
                  void fetchQuote().then((valid) => {
                    if (valid) setStep(4);
                  });
                  return;
                }
                if (step === 4) {
                  void createOrder();
                  return;
                }
                setStep((current) => current + 1);
              }}
              className="inline-flex items-center gap-2 rounded-full bg-[#ed3b43] px-6 py-2.5 text-sm font-semibold disabled:opacity-45"
            >
              {busy
                ? "Working…"
                : step === 4
                  ? "Create payment order"
                  : step === 3
                    ? "Review total"
                    : "Continue"}
              <ArrowRight aria-hidden="true" className="size-4" />
            </button>
          </div>
        )}
        {step === 5 && (
          <div className="mt-6 flex flex-wrap items-center gap-5">
            {paymentOrder?.provider === "RAZORPAY" &&
              checkoutClosed &&
              seconds > 0 && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setError("");
                    void openRazorpayCheckout(paymentOrder).catch((cause) =>
                      setError(
                        cause instanceof Error
                          ? cause.message
                          : "Razorpay Checkout could not be reopened.",
                      ),
                    );
                  }}
                  className="rounded-full bg-[#ed3b43] px-5 py-2.5 text-sm font-semibold disabled:opacity-45"
                >
                  Reopen payment order
                </button>
              )}
            <button
              type="button"
              onClick={() => setStep(4)}
              className="text-sm text-white/50 underline underline-offset-4"
            >
              Back to price review
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
