ALTER TYPE "FoodOrderStatus" ADD VALUE 'AWAITING_PAYMENT';

ALTER TABLE "Booking"
  ADD COLUMN "serviceFeeMinor" BIGINT NOT NULL DEFAULT 0,
  ADD COLUMN "taxMinor" BIGINT NOT NULL DEFAULT 0;

ALTER TABLE "Booking" DROP CONSTRAINT "Booking_amounts_check";
ALTER TABLE "Booking"
  ADD CONSTRAINT "Booking_amounts_check"
  CHECK (
    "subtotalMinor" >= 0
    AND "discountMinor" >= 0
    AND "discountMinor" <= "subtotalMinor"
    AND "serviceFeeMinor" >= 0
    AND "taxMinor" >= 0
    AND "totalMinor" = "subtotalMinor" - "discountMinor" + "serviceFeeMinor" + "taxMinor"
  );

CREATE TABLE "PaymentWebhookEvent" (
  "id" VARCHAR(128) NOT NULL,
  "eventType" TEXT NOT NULL,
  "processedAt" TIMESTAMP(3),
  "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "PaymentWebhookEvent_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "PaymentWebhookEvent_processedAt_receivedAt_idx"
  ON "PaymentWebhookEvent"("processedAt", "receivedAt");
CREATE INDEX "PaymentWebhookEvent_eventType_receivedAt_idx"
  ON "PaymentWebhookEvent"("eventType", "receivedAt");
