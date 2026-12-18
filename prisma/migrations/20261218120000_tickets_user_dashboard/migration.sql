-- CreateEnum
CREATE TYPE "EmailDeliveryStatus" AS ENUM ('PENDING', 'SENT', 'FAILED');

-- DropIndex
DROP INDEX "BookingItem_showtimeId_seatId_key";

-- AlterTable
ALTER TABLE "Booking" ADD COLUMN     "cancelledAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "BookingItem" ADD COLUMN     "isActive" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "Notification" ADD COLUMN     "dedupeKey" TEXT,
ADD COLUMN     "deliveryAttempts" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "emailStatus" "EmailDeliveryStatus",
ADD COLUMN     "lastDeliveryError" VARCHAR(256),
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE "Ticket" ADD COLUMN     "admittedAt" TIMESTAMP(3),
ADD COLUMN     "admittedByUserId" TEXT;

-- CreateTable
CREATE TABLE "UserPreference" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "preferredCityId" TEXT,
    "preferredFormats" "AuditoriumFormat"[] DEFAULT ARRAY[]::"AuditoriumFormat"[],
    "emailUpdates" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserPreference_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserPreferenceGenre" (
    "preferenceId" TEXT NOT NULL,
    "genreId" TEXT NOT NULL,

    CONSTRAINT "UserPreferenceGenre_pkey" PRIMARY KEY ("preferenceId","genreId")
);

-- CreateIndex
CREATE UNIQUE INDEX "UserPreference_userId_key" ON "UserPreference"("userId");

-- CreateIndex
CREATE INDEX "UserPreference_preferredCityId_idx" ON "UserPreference"("preferredCityId");

-- CreateIndex
CREATE INDEX "UserPreferenceGenre_genreId_idx" ON "UserPreferenceGenre"("genreId");

-- CreateIndex
CREATE INDEX "BookingItem_showtimeId_seatId_isActive_idx" ON "BookingItem"("showtimeId", "seatId", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "Notification_dedupeKey_key" ON "Notification"("dedupeKey");

-- CreateIndex
CREATE INDEX "Ticket_admittedAt_idx" ON "Ticket"("admittedAt");

-- CreateIndex
CREATE INDEX "Ticket_admittedByUserId_admittedAt_idx" ON "Ticket"("admittedByUserId", "admittedAt");

-- AddForeignKey
ALTER TABLE "UserPreference" ADD CONSTRAINT "UserPreference_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserPreference" ADD CONSTRAINT "UserPreference_preferredCityId_fkey" FOREIGN KEY ("preferredCityId") REFERENCES "City"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserPreferenceGenre" ADD CONSTRAINT "UserPreferenceGenre_preferenceId_fkey" FOREIGN KEY ("preferenceId") REFERENCES "UserPreference"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserPreferenceGenre" ADD CONSTRAINT "UserPreferenceGenre_genreId_fkey" FOREIGN KEY ("genreId") REFERENCES "Genre"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Ticket" ADD CONSTRAINT "Ticket_admittedByUserId_fkey" FOREIGN KEY ("admittedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Keep one active booking item per showtime-seat while retaining cancelled history.
CREATE UNIQUE INDEX "BookingItem_showtimeId_seatId_active_key"
ON "BookingItem"("showtimeId", "seatId")
WHERE "isActive" = true;
