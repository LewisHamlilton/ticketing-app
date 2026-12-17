import { describe, expect, it } from "vitest";
import { safeReturnTo } from "@/features/auth/lib/redirect";

describe("safeReturnTo", () => {
  it("keeps safe same-site paths and query strings", () => {
    expect(safeReturnTo("/bookings/abc?tab=upcoming#list")).toBe(
      "/bookings/abc?tab=upcoming#list",
    );
  });

  it.each([
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "javascript:alert(1)",
    "/path\u0000bad",
  ])("rejects unsafe target %s", (value) => {
    expect(safeReturnTo(value)).toBe("/");
  });
});
