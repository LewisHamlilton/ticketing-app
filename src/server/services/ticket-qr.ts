import { createHash, createHmac, timingSafeEqual } from "node:crypto";

const TOKEN_PREFIX = "CV3D1";

export class TicketQrConfigurationError extends Error {
  constructor() {
    super("Ticket QR signing is not configured.");
    this.name = "TicketQrConfigurationError";
  }
}

function signingSecret(secret = process.env.TICKET_QR_SECRET) {
  if (!secret || Buffer.byteLength(secret, "utf8") < 32)
    throw new TicketQrConfigurationError();
  return secret;
}

export function assertTicketQrConfiguration() {
  signingSecret();
}

function macForTicket(ticketId: string, secret?: string) {
  return createHmac("sha256", signingSecret(secret))
    .update("cineview-ticket:v1:" + ticketId)
    .digest("base64url");
}

export function createTicketQrToken(ticketId: string, secret?: string) {
  return [TOKEN_PREFIX, ticketId, macForTicket(ticketId, secret)].join(".");
}

export function hashTicketQrToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function verifyTicketQrToken(
  token: string,
  secret?: string,
): { ticketId: string; tokenHash: string } | null {
  const [prefix, ticketId, providedMac, ...extra] = token.split(".");
  if (
    prefix !== TOKEN_PREFIX ||
    !ticketId ||
    !/^[A-Za-z0-9_-]{8,100}$/.test(ticketId) ||
    !providedMac ||
    extra.length
  )
    return null;
  let expectedMac: Buffer;
  let suppliedMac: Buffer;
  try {
    expectedMac = Buffer.from(macForTicket(ticketId, secret), "base64url");
    suppliedMac = Buffer.from(providedMac, "base64url");
  } catch {
    return null;
  }
  if (
    suppliedMac.length !== expectedMac.length ||
    !timingSafeEqual(suppliedMac, expectedMac)
  )
    return null;
  return { ticketId, tokenHash: hashTicketQrToken(token) };
}
