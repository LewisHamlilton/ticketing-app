-- CreateTable
CREATE TABLE "TheatreListing" (
    "id" TEXT NOT NULL,
    "cityId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "sourceUrl" TEXT NOT NULL,
    "datasetDate" DATE NOT NULL,
    "coverage" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TheatreListing_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExternalShowtime" (
    "id" TEXT NOT NULL,
    "sourceKey" TEXT NOT NULL,
    "theatreId" TEXT NOT NULL,
    "movieId" TEXT,
    "movieTitle" TEXT NOT NULL,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "showDate" DATE NOT NULL,
    "language" TEXT,
    "format" TEXT,
    "sourceUrl" TEXT NOT NULL,
    "datasetDate" DATE NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ExternalShowtime_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TheatreListing_cityId_name_idx" ON "TheatreListing"("cityId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "TheatreListing_cityId_slug_key" ON "TheatreListing"("cityId", "slug");

-- CreateIndex
CREATE UNIQUE INDEX "ExternalShowtime_sourceKey_key" ON "ExternalShowtime"("sourceKey");

-- CreateIndex
CREATE INDEX "ExternalShowtime_theatreId_showDate_startsAt_idx" ON "ExternalShowtime"("theatreId", "showDate", "startsAt");

-- CreateIndex
CREATE INDEX "ExternalShowtime_movieId_startsAt_idx" ON "ExternalShowtime"("movieId", "startsAt");

-- AddForeignKey
ALTER TABLE "TheatreListing" ADD CONSTRAINT "TheatreListing_cityId_fkey" FOREIGN KEY ("cityId") REFERENCES "City"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExternalShowtime" ADD CONSTRAINT "ExternalShowtime_theatreId_fkey" FOREIGN KEY ("theatreId") REFERENCES "TheatreListing"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExternalShowtime" ADD CONSTRAINT "ExternalShowtime_movieId_fkey" FOREIGN KEY ("movieId") REFERENCES "Movie"("id") ON DELETE SET NULL ON UPDATE CASCADE;
