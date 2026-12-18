-- CreateTable
CREATE TABLE "EventOccurrence" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "eventVenueId" TEXT NOT NULL,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "capacity" INTEGER NOT NULL,
    "soldCount" INTEGER NOT NULL DEFAULT 0,
    "priceMinor" BIGINT NOT NULL,
    "currency" CHAR(3) NOT NULL,

    CONSTRAINT "EventOccurrence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EventTicketOrder" (
    "id" TEXT NOT NULL,
    "reference" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "occurrenceId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "totalMinor" BIGINT NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DEMO_CONFIRMED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EventTicketOrder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EventAdmissionTicket" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "ticketCode" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EventAdmissionTicket_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "EventOccurrence_eventId_startsAt_idx" ON "EventOccurrence"("eventId", "startsAt");

-- CreateIndex
CREATE INDEX "EventOccurrence_eventVenueId_startsAt_idx" ON "EventOccurrence"("eventVenueId", "startsAt");

-- CreateIndex
CREATE UNIQUE INDEX "EventTicketOrder_reference_key" ON "EventTicketOrder"("reference");

-- CreateIndex
CREATE INDEX "EventTicketOrder_userId_createdAt_idx" ON "EventTicketOrder"("userId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "EventAdmissionTicket_ticketCode_key" ON "EventAdmissionTicket"("ticketCode");

-- CreateIndex
CREATE INDEX "EventAdmissionTicket_orderId_idx" ON "EventAdmissionTicket"("orderId");

-- AddForeignKey
ALTER TABLE "EventOccurrence" ADD CONSTRAINT "EventOccurrence_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventOccurrence" ADD CONSTRAINT "EventOccurrence_eventVenueId_fkey" FOREIGN KEY ("eventVenueId") REFERENCES "EventVenue"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventTicketOrder" ADD CONSTRAINT "EventTicketOrder_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventTicketOrder" ADD CONSTRAINT "EventTicketOrder_occurrenceId_fkey" FOREIGN KEY ("occurrenceId") REFERENCES "EventOccurrence"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventAdmissionTicket" ADD CONSTRAINT "EventAdmissionTicket_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "EventTicketOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;

