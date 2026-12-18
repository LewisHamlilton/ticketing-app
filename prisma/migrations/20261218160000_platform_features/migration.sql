-- CreateEnum
CREATE TYPE "AdmissionType" AS ENUM ('ASSIGNED_SEATING', 'GENERAL_ADMISSION');

-- CreateEnum
CREATE TYPE "SupportStatus" AS ENUM ('OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED');

-- AlterTable
ALTER TABLE "Showtime" ADD COLUMN     "admissionType" "AdmissionType" NOT NULL DEFAULT 'ASSIGNED_SEATING';

-- CreateTable
CREATE TABLE "GeneralAdmissionInventory" (
    "showtimeId" TEXT NOT NULL,
    "capacity" INTEGER NOT NULL,
    "soldCount" INTEGER NOT NULL DEFAULT 0,
    "priceMinor" BIGINT NOT NULL,

    CONSTRAINT "GeneralAdmissionInventory_pkey" PRIMARY KEY ("showtimeId")
);

-- CreateTable
CREATE TABLE "SupportCase" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "subject" VARCHAR(160) NOT NULL,
    "status" "SupportStatus" NOT NULL DEFAULT 'OPEN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SupportCase_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SupportMessage" (
    "id" TEXT NOT NULL,
    "caseId" TEXT NOT NULL,
    "authorId" TEXT,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SupportMessage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GiftVoucher" (
    "id" TEXT NOT NULL,
    "codeHash" TEXT NOT NULL,
    "lastFour" CHAR(4) NOT NULL,
    "initialMinor" BIGINT NOT NULL,
    "remainingMinor" BIGINT NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "expiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GiftVoucher_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "GeneralAdmissionInventory_capacity_soldCount_idx" ON "GeneralAdmissionInventory"("capacity", "soldCount");

-- CreateIndex
CREATE INDEX "SupportCase_userId_updatedAt_idx" ON "SupportCase"("userId", "updatedAt");

-- CreateIndex
CREATE INDEX "SupportCase_status_updatedAt_idx" ON "SupportCase"("status", "updatedAt");

-- CreateIndex
CREATE INDEX "SupportMessage_caseId_createdAt_idx" ON "SupportMessage"("caseId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "GiftVoucher_codeHash_key" ON "GiftVoucher"("codeHash");

-- CreateIndex
CREATE INDEX "GiftVoucher_expiresAt_idx" ON "GiftVoucher"("expiresAt");

-- AddForeignKey
ALTER TABLE "GeneralAdmissionInventory" ADD CONSTRAINT "GeneralAdmissionInventory_showtimeId_fkey" FOREIGN KEY ("showtimeId") REFERENCES "Showtime"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupportCase" ADD CONSTRAINT "SupportCase_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupportMessage" ADD CONSTRAINT "SupportMessage_caseId_fkey" FOREIGN KEY ("caseId") REFERENCES "SupportCase"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupportMessage" ADD CONSTRAINT "SupportMessage_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

