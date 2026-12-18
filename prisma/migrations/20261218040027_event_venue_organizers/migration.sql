-- CreateTable
CREATE TABLE "EventVenueOrganizer" (
    "eventVenueId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EventVenueOrganizer_pkey" PRIMARY KEY ("eventVenueId","userId")
);

-- CreateIndex
CREATE INDEX "EventVenueOrganizer_userId_idx" ON "EventVenueOrganizer"("userId");

-- AddForeignKey
ALTER TABLE "EventVenueOrganizer" ADD CONSTRAINT "EventVenueOrganizer_eventVenueId_fkey" FOREIGN KEY ("eventVenueId") REFERENCES "EventVenue"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventVenueOrganizer" ADD CONSTRAINT "EventVenueOrganizer_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
