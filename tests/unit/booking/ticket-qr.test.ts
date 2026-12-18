import { describe, expect, it } from "vitest";
import {
  createTicketQrToken,
  hashTicketQrToken,
  verifyTicketQrToken,
} from "@/server/services/ticket-qr";

const secret = "unit-test-ticket-secret-that-is-at-least-32-bytes";

describe("one-time ticket QR token", () => {
  it("signs a non-guessable ticket identifier and verifies its digest", () => {
    const token = createTicketQrToken("tkt_1234567890abcdef", secret);
    const verified = verifyTicketQrToken(token, secret);
    expect(verified?.ticketId).toBe("tkt_1234567890abcdef");
    expect(verified?.tokenHash).toBe(hashTicketQrToken(token));
  });
  it("rejects altered tokens and tokens signed with another secret", () => {
    const token = createTicketQrToken("tkt_1234567890abcdef", secret);
    expect(verifyTicketQrToken(token + "x", secret)).toBeNull();
    expect(
      verifyTicketQrToken(
        token,
        "another-test-secret-that-is-at-least-32-bytes",
      ),
    ).toBeNull();
    expect(
      verifyTicketQrToken("CV3D1.tkt_1234567890abcdef.nope", secret),
    ).toBeNull();
  });
  it("fails closed when signing is not configured", () => {
    expect(() => createTicketQrToken("tkt_1234567890abcdef", "short")).toThrow(
      "not configured",
    );
  });
});
