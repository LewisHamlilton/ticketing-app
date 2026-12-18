import { afterEach, describe, expect, it } from "vitest";
import { canCancelAtShowtime } from "@/server/services/cancellation-policy";

const priorCutoff = process.env.BOOKING_CANCEL_CUTOFF_MINUTES;
afterEach(() => {
  if (priorCutoff === undefined)
    delete process.env.BOOKING_CANCEL_CUTOFF_MINUTES;
  else process.env.BOOKING_CANCEL_CUTOFF_MINUTES = priorCutoff;
});

describe("booking cancellation cutoff", () => {
  it("allows cancellation outside and at the configured cutoff", () => {
    process.env.BOOKING_CANCEL_CUTOFF_MINUTES = "120";
    const now = Date.now();
    expect(canCancelAtShowtime(new Date(now + 121 * 60_000), now)).toBe(true);
    expect(canCancelAtShowtime(new Date(now + 120 * 60_000), now)).toBe(true);
  });
  it("blocks cancellation after the cutoff and for invalid policies", () => {
    process.env.BOOKING_CANCEL_CUTOFF_MINUTES = "120";
    expect(canCancelAtShowtime(new Date(Date.now() + 119 * 60_000))).toBe(
      false,
    );
    process.env.BOOKING_CANCEL_CUTOFF_MINUTES = "-1";
    expect(canCancelAtShowtime(new Date(Date.now() + 1_000_000_000))).toBe(
      false,
    );
  });
});
