-- CreateEnum
CREATE TYPE "CinemaFacilityType" AS ENUM ('PARKING', 'FOOD_AND_BEVERAGE', 'ACCESSIBLE_ENTRY', 'WHEELCHAIR_SEATING', 'RECLINER_SEATING', 'RESTROOM', 'PUBLIC_TRANSIT', 'PREPAID_PARKING');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "AuditoriumFormat" ADD VALUE 'TWO_D';
ALTER TYPE "AuditoriumFormat" ADD VALUE 'THREE_D';
ALTER TYPE "AuditoriumFormat" ADD VALUE 'IMAX';
ALTER TYPE "AuditoriumFormat" ADD VALUE 'IMAX_3D';
ALTER TYPE "AuditoriumFormat" ADD VALUE 'IMAX_LASER';
ALTER TYPE "AuditoriumFormat" ADD VALUE 'DOLBY_CINEMA';
ALTER TYPE "AuditoriumFormat" ADD VALUE '4DX';
ALTER TYPE "AuditoriumFormat" ADD VALUE 'MX4D';
ALTER TYPE "AuditoriumFormat" ADD VALUE 'SCREENX';
ALTER TYPE "AuditoriumFormat" ADD VALUE 'OTHER';

-- AlterTable
ALTER TABLE "Auditorium" ADD COLUMN     "customFormatLabel" TEXT;

-- AlterTable
ALTER TABLE "Movie" ADD COLUMN     "tmdbVoteAverage" DOUBLE PRECISION,
ADD COLUMN     "tmdbVoteCount" INTEGER;

-- AlterTable
ALTER TABLE "Showtime" ADD COLUMN     "customFormatLabel" TEXT;

-- CreateTable
CREATE TABLE "CinemaFacility" (
    "id" TEXT NOT NULL,
    "cinemaId" TEXT NOT NULL,
    "type" "CinemaFacilityType" NOT NULL,
    "description" TEXT,

    CONSTRAINT "CinemaFacility_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CinemaFacility_type_cinemaId_idx" ON "CinemaFacility"("type", "cinemaId");

-- CreateIndex
CREATE UNIQUE INDEX "CinemaFacility_cinemaId_type_key" ON "CinemaFacility"("cinemaId", "type");

-- AddForeignKey
ALTER TABLE "CinemaFacility" ADD CONSTRAINT "CinemaFacility_cinemaId_fkey" FOREIGN KEY ("cinemaId") REFERENCES "Cinema"("id") ON DELETE CASCADE ON UPDATE CASCADE;
