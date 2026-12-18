ALTER TABLE "Booking" ADD COLUMN "paymentExpiresAt" TIMESTAMP(3);

CREATE INDEX "Booking_status_paymentExpiresAt_idx" ON "Booking"("status", "paymentExpiresAt");
