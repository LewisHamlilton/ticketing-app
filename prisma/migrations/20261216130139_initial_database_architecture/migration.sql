-- CreateEnum
CREATE TYPE "AuditoriumFormat" AS ENUM ('STANDARD', 'PREMIUM_LARGE_FORMAT', 'IMMERSIVE_AUDIO', 'PANORAMIC', 'EVENT');

-- CreateEnum
CREATE TYPE "LayoutStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'RETIRED');

-- CreateEnum
CREATE TYPE "ScreenGeometryType" AS ENUM ('FLAT', 'CURVED', 'PANORAMIC');

-- CreateEnum
CREATE TYPE "ShowtimeStatus" AS ENUM ('SCHEDULED', 'CANCELLED', 'COMPLETED', 'SOLD_OUT');

-- CreateEnum
CREATE TYPE "SeatAvailabilityStatus" AS ENUM ('AVAILABLE', 'HELD', 'BOOKED', 'BLOCKED');

-- CreateEnum
CREATE TYPE "SeatHoldStatus" AS ENUM ('ACTIVE', 'CONVERTED', 'EXPIRED', 'RELEASED');

-- CreateEnum
CREATE TYPE "BookingStatus" AS ENUM ('PENDING_PAYMENT', 'CONFIRMED', 'CANCELLED', 'EXPIRED', 'REFUNDED');

-- CreateEnum
CREATE TYPE "PaymentProvider" AS ENUM ('RAZORPAY', 'DEMO');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('CREATED', 'AUTHORIZED', 'CAPTURED', 'FAILED', 'PARTIALLY_REFUNDED', 'REFUNDED');

-- CreateEnum
CREATE TYPE "RefundStatus" AS ENUM ('PENDING', 'PROCESSED', 'FAILED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "CouponDiscountType" AS ENUM ('FIXED_AMOUNT', 'PERCENTAGE');

-- CreateEnum
CREATE TYPE "FoodOrderStatus" AS ENUM ('PLACED', 'ACCEPTED', 'PREPARING', 'READY', 'COLLECTED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "EventStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'CANCELLED', 'COMPLETED');

-- CreateEnum
CREATE TYPE "NotificationChannel" AS ENUM ('IN_APP', 'EMAIL', 'SMS', 'PUSH');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "name" TEXT,
    "email" TEXT,
    "emailVerified" TIMESTAMP(3),
    "image" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Account" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "providerAccountId" TEXT NOT NULL,
    "refresh_token" TEXT,
    "access_token" TEXT,
    "expires_at" INTEGER,
    "token_type" TEXT,
    "scope" TEXT,
    "id_token" TEXT,
    "session_state" TEXT,

    CONSTRAINT "Account_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Session" (
    "sessionToken" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("sessionToken")
);

-- CreateTable
CREATE TABLE "VerificationToken" (
    "identifier" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL
);

-- CreateTable
CREATE TABLE "City" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "region" TEXT,
    "countryCode" CHAR(2) NOT NULL,
    "timezone" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "City_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Movie" (
    "id" TEXT NOT NULL,
    "tmdbId" INTEGER,
    "title" TEXT NOT NULL,
    "originalTitle" TEXT,
    "slug" TEXT NOT NULL,
    "synopsis" TEXT,
    "runtimeMinutes" INTEGER,
    "releaseDate" DATE,
    "certificate" TEXT,
    "posterPath" TEXT,
    "backdropPath" TEXT,
    "originalLanguageId" TEXT,
    "metadataSource" TEXT NOT NULL DEFAULT 'seed',
    "metadataUpdatedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Movie_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Genre" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,

    CONSTRAINT "Genre_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MovieGenre" (
    "movieId" TEXT NOT NULL,
    "genreId" TEXT NOT NULL,

    CONSTRAINT "MovieGenre_pkey" PRIMARY KEY ("movieId","genreId")
);

-- CreateTable
CREATE TABLE "Language" (
    "id" TEXT NOT NULL,
    "code" VARCHAR(12) NOT NULL,
    "englishName" TEXT NOT NULL,
    "nativeName" TEXT,

    CONSTRAINT "Language_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MovieLanguage" (
    "movieId" TEXT NOT NULL,
    "languageId" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'AUDIO',

    CONSTRAINT "MovieLanguage_pkey" PRIMARY KEY ("movieId","languageId","kind")
);

-- CreateTable
CREATE TABLE "Cast" (
    "id" TEXT NOT NULL,
    "externalId" TEXT,
    "name" TEXT NOT NULL,
    "profilePath" TEXT,

    CONSTRAINT "Cast_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MovieCast" (
    "movieId" TEXT NOT NULL,
    "castId" TEXT NOT NULL,
    "characterName" TEXT,
    "billingOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "MovieCast_pkey" PRIMARY KEY ("movieId","castId")
);

-- CreateTable
CREATE TABLE "Crew" (
    "id" TEXT NOT NULL,
    "externalId" TEXT,
    "name" TEXT NOT NULL,
    "profilePath" TEXT,

    CONSTRAINT "Crew_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MovieCrew" (
    "movieId" TEXT NOT NULL,
    "crewId" TEXT NOT NULL,
    "department" TEXT,
    "job" TEXT NOT NULL,

    CONSTRAINT "MovieCrew_pkey" PRIMARY KEY ("movieId","crewId","job")
);

-- CreateTable
CREATE TABLE "Cinema" (
    "id" TEXT NOT NULL,
    "cityId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "postalCode" TEXT,
    "timezone" TEXT NOT NULL,
    "latitude" DECIMAL(9,6),
    "longitude" DECIMAL(9,6),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Cinema_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EventVenue" (
    "id" TEXT NOT NULL,
    "cityId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "timezone" TEXT NOT NULL,
    "latitude" DECIMAL(9,6),
    "longitude" DECIMAL(9,6),
    "isAccessible" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "EventVenue_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Auditorium" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "cinemaId" TEXT,
    "eventVenueId" TEXT,
    "name" TEXT NOT NULL,
    "format" "AuditoriumFormat" NOT NULL DEFAULT 'STANDARD',
    "isAccessible" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Auditorium_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditoriumLayout" (
    "id" TEXT NOT NULL,
    "auditoriumId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AuditoriumLayout_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LayoutVersion" (
    "id" TEXT NOT NULL,
    "layoutId" TEXT NOT NULL,
    "auditoriumId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "status" "LayoutStatus" NOT NULL DEFAULT 'DRAFT',
    "widthMeters" DECIMAL(8,3) NOT NULL,
    "depthMeters" DECIMAL(8,3) NOT NULL,
    "heightMeters" DECIMAL(8,3) NOT NULL,
    "screenGeometry" "ScreenGeometryType" NOT NULL,
    "screenWidthMeters" DECIMAL(8,3) NOT NULL,
    "screenHeightMeters" DECIMAL(8,3) NOT NULL,
    "screenCenterXMeters" DECIMAL(8,3) NOT NULL,
    "screenCenterYMeters" DECIMAL(8,3) NOT NULL,
    "screenCenterZMeters" DECIMAL(8,3) NOT NULL,
    "screenCurvatureRadiusMeters" DECIMAL(8,3),
    "screenArcDegrees" DECIMAL(6,3),
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LayoutVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LayoutRow" (
    "id" TEXT NOT NULL,
    "layoutVersionId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL,
    "elevationYMeters" DECIMAL(8,3) NOT NULL,
    "rakeDegrees" DECIMAL(6,3) NOT NULL DEFAULT 0,
    "curveRadiusMeters" DECIMAL(8,3),

    CONSTRAINT "LayoutRow_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LayoutAisle" (
    "id" TEXT NOT NULL,
    "layoutVersionId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "widthMeters" DECIMAL(6,3) NOT NULL,
    "isStepFree" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "LayoutAisle_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LayoutAislePoint" (
    "id" TEXT NOT NULL,
    "aisleId" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL,
    "xMeters" DECIMAL(8,3) NOT NULL,
    "yMeters" DECIMAL(8,3) NOT NULL,
    "zMeters" DECIMAL(8,3) NOT NULL,

    CONSTRAINT "LayoutAislePoint_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SeatCategory" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "priceAdjustmentMinor" BIGINT NOT NULL DEFAULT 0,
    "colorHex" TEXT,
    "isAccessible" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "SeatCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Seat" (
    "id" TEXT NOT NULL,
    "layoutVersionId" TEXT NOT NULL,
    "auditoriumId" TEXT NOT NULL,
    "rowId" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "seatNumber" INTEGER NOT NULL,
    "positionXMeters" DECIMAL(8,3) NOT NULL,
    "positionYMeters" DECIMAL(8,3) NOT NULL,
    "positionZMeters" DECIMAL(8,3) NOT NULL,
    "rotationXDegrees" DECIMAL(7,3) NOT NULL DEFAULT 0,
    "rotationYDegrees" DECIMAL(7,3) NOT NULL DEFAULT 0,
    "rotationZDegrees" DECIMAL(7,3) NOT NULL DEFAULT 0,
    "isWheelchairAccessible" BOOLEAN NOT NULL DEFAULT false,
    "isTransferSeat" BOOLEAN NOT NULL DEFAULT false,
    "isCompanionSeat" BOOLEAN NOT NULL DEFAULT false,
    "hasExtraLegroom" BOOLEAN NOT NULL DEFAULT false,
    "accessibilityNotes" TEXT,
    "isEnabled" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "Seat_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Showtime" (
    "id" TEXT NOT NULL,
    "referenceCode" TEXT NOT NULL,
    "movieId" TEXT,
    "eventId" TEXT,
    "auditoriumId" TEXT NOT NULL,
    "layoutVersionId" TEXT NOT NULL,
    "languageId" TEXT,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "format" "AuditoriumFormat" NOT NULL,
    "status" "ShowtimeStatus" NOT NULL DEFAULT 'SCHEDULED',
    "currency" CHAR(3) NOT NULL,
    "basePriceMinor" BIGINT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Showtime_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ShowtimeSeat" (
    "showtimeId" TEXT NOT NULL,
    "seatId" TEXT NOT NULL,
    "layoutVersionId" TEXT NOT NULL,
    "auditoriumId" TEXT NOT NULL,
    "status" "SeatAvailabilityStatus" NOT NULL DEFAULT 'AVAILABLE',
    "priceMinor" BIGINT NOT NULL,
    "holdId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ShowtimeSeat_pkey" PRIMARY KEY ("showtimeId","seatId")
);

-- CreateTable
CREATE TABLE "SeatHold" (
    "id" TEXT NOT NULL,
    "showtimeId" TEXT NOT NULL,
    "userId" TEXT,
    "sessionToken" TEXT,
    "idempotencyKey" VARCHAR(128) NOT NULL,
    "status" "SeatHoldStatus" NOT NULL DEFAULT 'ACTIVE',
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "releasedAt" TIMESTAMP(3),

    CONSTRAINT "SeatHold_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Booking" (
    "id" TEXT NOT NULL,
    "bookingReference" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "showtimeId" TEXT NOT NULL,
    "seatHoldId" TEXT,
    "couponId" TEXT,
    "status" "BookingStatus" NOT NULL DEFAULT 'PENDING_PAYMENT',
    "subtotalMinor" BIGINT NOT NULL,
    "discountMinor" BIGINT NOT NULL DEFAULT 0,
    "totalMinor" BIGINT NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "confirmedAt" TIMESTAMP(3),

    CONSTRAINT "Booking_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BookingItem" (
    "id" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "showtimeId" TEXT NOT NULL,
    "seatId" TEXT NOT NULL,
    "seatCodeSnapshot" TEXT NOT NULL,
    "categoryNameSnapshot" TEXT NOT NULL,
    "unitPriceMinor" BIGINT NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BookingItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Payment" (
    "id" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "provider" "PaymentProvider" NOT NULL,
    "providerOrderId" TEXT,
    "providerPaymentId" TEXT,
    "amountMinor" BIGINT NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "status" "PaymentStatus" NOT NULL DEFAULT 'CREATED',
    "idempotencyKey" VARCHAR(128) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "authorizedAt" TIMESTAMP(3),
    "capturedAt" TIMESTAMP(3),

    CONSTRAINT "Payment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Refund" (
    "id" TEXT NOT NULL,
    "paymentId" TEXT NOT NULL,
    "providerRefundId" TEXT,
    "amountMinor" BIGINT NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "status" "RefundStatus" NOT NULL DEFAULT 'PENDING',
    "reason" TEXT,
    "idempotencyKey" VARCHAR(128) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "processedAt" TIMESTAMP(3),

    CONSTRAINT "Refund_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Ticket" (
    "id" TEXT NOT NULL,
    "bookingItemId" TEXT NOT NULL,
    "ticketCode" TEXT NOT NULL,
    "qrTokenHash" TEXT NOT NULL,
    "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revokedAt" TIMESTAMP(3),

    CONSTRAINT "Ticket_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FoodItem" (
    "id" TEXT NOT NULL,
    "cinemaId" TEXT NOT NULL,
    "sku" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "priceMinor" BIGINT NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "isAvailable" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "FoodItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FoodOrder" (
    "id" TEXT NOT NULL,
    "orderReference" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "cinemaId" TEXT NOT NULL,
    "showtimeId" TEXT,
    "bookingId" TEXT,
    "status" "FoodOrderStatus" NOT NULL DEFAULT 'PLACED',
    "subtotalMinor" BIGINT NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "pickupCode" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FoodOrder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FoodOrderItem" (
    "id" TEXT NOT NULL,
    "foodOrderId" TEXT NOT NULL,
    "foodItemId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "unitPriceMinor" BIGINT NOT NULL,
    "nameSnapshot" TEXT NOT NULL,

    CONSTRAINT "FoodOrderItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Coupon" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "description" TEXT,
    "discountType" "CouponDiscountType" NOT NULL,
    "amountOffMinor" BIGINT,
    "percentageBasisPoints" INTEGER,
    "currency" CHAR(3),
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "maxRedemptions" INTEGER,
    "redeemedCount" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Coupon_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Review" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "movieId" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "title" TEXT,
    "body" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Review_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Favourite" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "movieId" TEXT,
    "eventId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Favourite_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Event" (
    "id" TEXT NOT NULL,
    "eventVenueId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "category" TEXT NOT NULL,
    "status" "EventStatus" NOT NULL DEFAULT 'DRAFT',
    "startsAt" TIMESTAMP(3),
    "endsAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Event_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Notification" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "channel" "NotificationChannel" NOT NULL DEFAULT 'IN_APP',
    "kind" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "payload" JSONB,
    "readAt" TIMESTAMP(3),
    "sentAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT,
    "requestId" TEXT,
    "metadata" JSONB,
    "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_createdAt_idx" ON "User"("createdAt");

-- CreateIndex
CREATE INDEX "Account_userId_idx" ON "Account"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Account_provider_providerAccountId_key" ON "Account"("provider", "providerAccountId");

-- CreateIndex
CREATE INDEX "Session_userId_idx" ON "Session"("userId");

-- CreateIndex
CREATE INDEX "Session_expires_idx" ON "Session"("expires");

-- CreateIndex
CREATE UNIQUE INDEX "VerificationToken_token_key" ON "VerificationToken"("token");

-- CreateIndex
CREATE INDEX "VerificationToken_expires_idx" ON "VerificationToken"("expires");

-- CreateIndex
CREATE UNIQUE INDEX "VerificationToken_identifier_token_key" ON "VerificationToken"("identifier", "token");

-- CreateIndex
CREATE UNIQUE INDEX "City_slug_key" ON "City"("slug");

-- CreateIndex
CREATE INDEX "City_countryCode_name_idx" ON "City"("countryCode", "name");

-- CreateIndex
CREATE UNIQUE INDEX "Movie_tmdbId_key" ON "Movie"("tmdbId");

-- CreateIndex
CREATE UNIQUE INDEX "Movie_slug_key" ON "Movie"("slug");

-- CreateIndex
CREATE INDEX "Movie_releaseDate_idx" ON "Movie"("releaseDate");

-- CreateIndex
CREATE INDEX "Movie_title_idx" ON "Movie"("title");

-- CreateIndex
CREATE UNIQUE INDEX "Genre_name_key" ON "Genre"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Genre_slug_key" ON "Genre"("slug");

-- CreateIndex
CREATE INDEX "MovieGenre_genreId_movieId_idx" ON "MovieGenre"("genreId", "movieId");

-- CreateIndex
CREATE UNIQUE INDEX "Language_code_key" ON "Language"("code");

-- CreateIndex
CREATE INDEX "Language_englishName_idx" ON "Language"("englishName");

-- CreateIndex
CREATE INDEX "MovieLanguage_languageId_movieId_idx" ON "MovieLanguage"("languageId", "movieId");

-- CreateIndex
CREATE UNIQUE INDEX "Cast_externalId_key" ON "Cast"("externalId");

-- CreateIndex
CREATE INDEX "Cast_name_idx" ON "Cast"("name");

-- CreateIndex
CREATE INDEX "MovieCast_movieId_billingOrder_idx" ON "MovieCast"("movieId", "billingOrder");

-- CreateIndex
CREATE INDEX "MovieCast_castId_idx" ON "MovieCast"("castId");

-- CreateIndex
CREATE UNIQUE INDEX "Crew_externalId_key" ON "Crew"("externalId");

-- CreateIndex
CREATE INDEX "Crew_name_idx" ON "Crew"("name");

-- CreateIndex
CREATE INDEX "MovieCrew_movieId_department_job_idx" ON "MovieCrew"("movieId", "department", "job");

-- CreateIndex
CREATE INDEX "MovieCrew_crewId_idx" ON "MovieCrew"("crewId");

-- CreateIndex
CREATE UNIQUE INDEX "Cinema_slug_key" ON "Cinema"("slug");

-- CreateIndex
CREATE INDEX "Cinema_cityId_isActive_name_idx" ON "Cinema"("cityId", "isActive", "name");

-- CreateIndex
CREATE UNIQUE INDEX "EventVenue_slug_key" ON "EventVenue"("slug");

-- CreateIndex
CREATE INDEX "EventVenue_cityId_name_idx" ON "EventVenue"("cityId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "Auditorium_code_key" ON "Auditorium"("code");

-- CreateIndex
CREATE INDEX "Auditorium_cinemaId_format_idx" ON "Auditorium"("cinemaId", "format");

-- CreateIndex
CREATE INDEX "Auditorium_eventVenueId_format_idx" ON "Auditorium"("eventVenueId", "format");

-- CreateIndex
CREATE INDEX "AuditoriumLayout_auditoriumId_idx" ON "AuditoriumLayout"("auditoriumId");

-- CreateIndex
CREATE UNIQUE INDEX "AuditoriumLayout_auditoriumId_name_key" ON "AuditoriumLayout"("auditoriumId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "AuditoriumLayout_id_auditoriumId_key" ON "AuditoriumLayout"("id", "auditoriumId");

-- CreateIndex
CREATE INDEX "LayoutVersion_auditoriumId_status_idx" ON "LayoutVersion"("auditoriumId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "LayoutVersion_layoutId_version_key" ON "LayoutVersion"("layoutId", "version");

-- CreateIndex
CREATE UNIQUE INDEX "LayoutVersion_id_auditoriumId_key" ON "LayoutVersion"("id", "auditoriumId");

-- CreateIndex
CREATE INDEX "LayoutRow_layoutVersionId_sortOrder_idx" ON "LayoutRow"("layoutVersionId", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "LayoutRow_layoutVersionId_label_key" ON "LayoutRow"("layoutVersionId", "label");

-- CreateIndex
CREATE UNIQUE INDEX "LayoutRow_layoutVersionId_sortOrder_key" ON "LayoutRow"("layoutVersionId", "sortOrder");

-- CreateIndex
CREATE INDEX "LayoutAisle_layoutVersionId_idx" ON "LayoutAisle"("layoutVersionId");

-- CreateIndex
CREATE UNIQUE INDEX "LayoutAisle_layoutVersionId_label_key" ON "LayoutAisle"("layoutVersionId", "label");

-- CreateIndex
CREATE INDEX "LayoutAislePoint_aisleId_sortOrder_idx" ON "LayoutAislePoint"("aisleId", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "LayoutAislePoint_aisleId_sortOrder_key" ON "LayoutAislePoint"("aisleId", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "SeatCategory_code_key" ON "SeatCategory"("code");

-- CreateIndex
CREATE INDEX "Seat_layoutVersionId_rowId_idx" ON "Seat"("layoutVersionId", "rowId");

-- CreateIndex
CREATE INDEX "Seat_categoryId_isEnabled_idx" ON "Seat"("categoryId", "isEnabled");

-- CreateIndex
CREATE INDEX "Seat_isWheelchairAccessible_isEnabled_idx" ON "Seat"("isWheelchairAccessible", "isEnabled");

-- CreateIndex
CREATE UNIQUE INDEX "Seat_layoutVersionId_code_key" ON "Seat"("layoutVersionId", "code");

-- CreateIndex
CREATE UNIQUE INDEX "Seat_layoutVersionId_rowId_seatNumber_key" ON "Seat"("layoutVersionId", "rowId", "seatNumber");

-- CreateIndex
CREATE UNIQUE INDEX "Seat_id_layoutVersionId_auditoriumId_key" ON "Seat"("id", "layoutVersionId", "auditoriumId");

-- CreateIndex
CREATE UNIQUE INDEX "Showtime_referenceCode_key" ON "Showtime"("referenceCode");

-- CreateIndex
CREATE INDEX "Showtime_startsAt_status_idx" ON "Showtime"("startsAt", "status");

-- CreateIndex
CREATE INDEX "Showtime_movieId_startsAt_status_idx" ON "Showtime"("movieId", "startsAt", "status");

-- CreateIndex
CREATE INDEX "Showtime_eventId_startsAt_status_idx" ON "Showtime"("eventId", "startsAt", "status");

-- CreateIndex
CREATE INDEX "Showtime_auditoriumId_startsAt_idx" ON "Showtime"("auditoriumId", "startsAt");

-- CreateIndex
CREATE INDEX "Showtime_languageId_startsAt_idx" ON "Showtime"("languageId", "startsAt");

-- CreateIndex
CREATE UNIQUE INDEX "Showtime_id_layoutVersionId_key" ON "Showtime"("id", "layoutVersionId");

-- CreateIndex
CREATE INDEX "ShowtimeSeat_showtimeId_status_idx" ON "ShowtimeSeat"("showtimeId", "status");

-- CreateIndex
CREATE INDEX "ShowtimeSeat_holdId_showtimeId_idx" ON "ShowtimeSeat"("holdId", "showtimeId");

-- CreateIndex
CREATE UNIQUE INDEX "SeatHold_idempotencyKey_key" ON "SeatHold"("idempotencyKey");

-- CreateIndex
CREATE INDEX "SeatHold_showtimeId_status_expiresAt_idx" ON "SeatHold"("showtimeId", "status", "expiresAt");

-- CreateIndex
CREATE INDEX "SeatHold_userId_createdAt_idx" ON "SeatHold"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "SeatHold_sessionToken_idx" ON "SeatHold"("sessionToken");

-- CreateIndex
CREATE UNIQUE INDEX "SeatHold_id_showtimeId_key" ON "SeatHold"("id", "showtimeId");

-- CreateIndex
CREATE UNIQUE INDEX "Booking_bookingReference_key" ON "Booking"("bookingReference");

-- CreateIndex
CREATE UNIQUE INDEX "Booking_seatHoldId_key" ON "Booking"("seatHoldId");

-- CreateIndex
CREATE INDEX "Booking_userId_createdAt_idx" ON "Booking"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "Booking_showtimeId_status_createdAt_idx" ON "Booking"("showtimeId", "status", "createdAt");

-- CreateIndex
CREATE INDEX "Booking_couponId_idx" ON "Booking"("couponId");

-- CreateIndex
CREATE UNIQUE INDEX "Booking_id_showtimeId_key" ON "Booking"("id", "showtimeId");

-- CreateIndex
CREATE INDEX "BookingItem_bookingId_idx" ON "BookingItem"("bookingId");

-- CreateIndex
CREATE UNIQUE INDEX "BookingItem_showtimeId_seatId_key" ON "BookingItem"("showtimeId", "seatId");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_providerOrderId_key" ON "Payment"("providerOrderId");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_providerPaymentId_key" ON "Payment"("providerPaymentId");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_idempotencyKey_key" ON "Payment"("idempotencyKey");

-- CreateIndex
CREATE INDEX "Payment_bookingId_status_idx" ON "Payment"("bookingId", "status");

-- CreateIndex
CREATE INDEX "Payment_provider_createdAt_idx" ON "Payment"("provider", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Refund_providerRefundId_key" ON "Refund"("providerRefundId");

-- CreateIndex
CREATE UNIQUE INDEX "Refund_idempotencyKey_key" ON "Refund"("idempotencyKey");

-- CreateIndex
CREATE INDEX "Refund_paymentId_status_idx" ON "Refund"("paymentId", "status");

-- CreateIndex
CREATE INDEX "Refund_createdAt_idx" ON "Refund"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Ticket_bookingItemId_key" ON "Ticket"("bookingItemId");

-- CreateIndex
CREATE UNIQUE INDEX "Ticket_ticketCode_key" ON "Ticket"("ticketCode");

-- CreateIndex
CREATE UNIQUE INDEX "Ticket_qrTokenHash_key" ON "Ticket"("qrTokenHash");

-- CreateIndex
CREATE INDEX "Ticket_issuedAt_idx" ON "Ticket"("issuedAt");

-- CreateIndex
CREATE INDEX "FoodItem_cinemaId_isAvailable_name_idx" ON "FoodItem"("cinemaId", "isAvailable", "name");

-- CreateIndex
CREATE UNIQUE INDEX "FoodItem_cinemaId_sku_key" ON "FoodItem"("cinemaId", "sku");

-- CreateIndex
CREATE UNIQUE INDEX "FoodOrder_orderReference_key" ON "FoodOrder"("orderReference");

-- CreateIndex
CREATE INDEX "FoodOrder_userId_createdAt_idx" ON "FoodOrder"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "FoodOrder_cinemaId_status_createdAt_idx" ON "FoodOrder"("cinemaId", "status", "createdAt");

-- CreateIndex
CREATE INDEX "FoodOrder_showtimeId_idx" ON "FoodOrder"("showtimeId");

-- CreateIndex
CREATE INDEX "FoodOrder_bookingId_idx" ON "FoodOrder"("bookingId");

-- CreateIndex
CREATE INDEX "FoodOrderItem_foodItemId_idx" ON "FoodOrderItem"("foodItemId");

-- CreateIndex
CREATE UNIQUE INDEX "FoodOrderItem_foodOrderId_foodItemId_key" ON "FoodOrderItem"("foodOrderId", "foodItemId");

-- CreateIndex
CREATE UNIQUE INDEX "Coupon_code_key" ON "Coupon"("code");

-- CreateIndex
CREATE INDEX "Coupon_isActive_startsAt_endsAt_idx" ON "Coupon"("isActive", "startsAt", "endsAt");

-- CreateIndex
CREATE INDEX "Review_movieId_createdAt_idx" ON "Review"("movieId", "createdAt");

-- CreateIndex
CREATE INDEX "Review_rating_createdAt_idx" ON "Review"("rating", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Review_userId_movieId_key" ON "Review"("userId", "movieId");

-- CreateIndex
CREATE INDEX "Favourite_userId_createdAt_idx" ON "Favourite"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "Favourite_movieId_idx" ON "Favourite"("movieId");

-- CreateIndex
CREATE INDEX "Favourite_eventId_idx" ON "Favourite"("eventId");

-- CreateIndex
CREATE UNIQUE INDEX "Event_slug_key" ON "Event"("slug");

-- CreateIndex
CREATE INDEX "Event_eventVenueId_status_startsAt_idx" ON "Event"("eventVenueId", "status", "startsAt");

-- CreateIndex
CREATE INDEX "Event_category_status_idx" ON "Event"("category", "status");

-- CreateIndex
CREATE INDEX "Notification_userId_readAt_createdAt_idx" ON "Notification"("userId", "readAt", "createdAt");

-- CreateIndex
CREATE INDEX "Notification_channel_sentAt_idx" ON "Notification"("channel", "sentAt");

-- CreateIndex
CREATE INDEX "AuditLog_entityType_entityId_occurredAt_idx" ON "AuditLog"("entityType", "entityId", "occurredAt");

-- CreateIndex
CREATE INDEX "AuditLog_userId_occurredAt_idx" ON "AuditLog"("userId", "occurredAt");

-- CreateIndex
CREATE INDEX "AuditLog_action_occurredAt_idx" ON "AuditLog"("action", "occurredAt");

-- CreateIndex
CREATE INDEX "AuditLog_requestId_idx" ON "AuditLog"("requestId");

-- AddForeignKey
ALTER TABLE "Account" ADD CONSTRAINT "Account_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Movie" ADD CONSTRAINT "Movie_originalLanguageId_fkey" FOREIGN KEY ("originalLanguageId") REFERENCES "Language"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MovieGenre" ADD CONSTRAINT "MovieGenre_movieId_fkey" FOREIGN KEY ("movieId") REFERENCES "Movie"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MovieGenre" ADD CONSTRAINT "MovieGenre_genreId_fkey" FOREIGN KEY ("genreId") REFERENCES "Genre"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MovieLanguage" ADD CONSTRAINT "MovieLanguage_movieId_fkey" FOREIGN KEY ("movieId") REFERENCES "Movie"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MovieLanguage" ADD CONSTRAINT "MovieLanguage_languageId_fkey" FOREIGN KEY ("languageId") REFERENCES "Language"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MovieCast" ADD CONSTRAINT "MovieCast_movieId_fkey" FOREIGN KEY ("movieId") REFERENCES "Movie"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MovieCast" ADD CONSTRAINT "MovieCast_castId_fkey" FOREIGN KEY ("castId") REFERENCES "Cast"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MovieCrew" ADD CONSTRAINT "MovieCrew_movieId_fkey" FOREIGN KEY ("movieId") REFERENCES "Movie"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MovieCrew" ADD CONSTRAINT "MovieCrew_crewId_fkey" FOREIGN KEY ("crewId") REFERENCES "Crew"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Cinema" ADD CONSTRAINT "Cinema_cityId_fkey" FOREIGN KEY ("cityId") REFERENCES "City"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventVenue" ADD CONSTRAINT "EventVenue_cityId_fkey" FOREIGN KEY ("cityId") REFERENCES "City"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Auditorium" ADD CONSTRAINT "Auditorium_cinemaId_fkey" FOREIGN KEY ("cinemaId") REFERENCES "Cinema"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Auditorium" ADD CONSTRAINT "Auditorium_eventVenueId_fkey" FOREIGN KEY ("eventVenueId") REFERENCES "EventVenue"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditoriumLayout" ADD CONSTRAINT "AuditoriumLayout_auditoriumId_fkey" FOREIGN KEY ("auditoriumId") REFERENCES "Auditorium"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LayoutVersion" ADD CONSTRAINT "LayoutVersion_layoutId_auditoriumId_fkey" FOREIGN KEY ("layoutId", "auditoriumId") REFERENCES "AuditoriumLayout"("id", "auditoriumId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LayoutRow" ADD CONSTRAINT "LayoutRow_layoutVersionId_fkey" FOREIGN KEY ("layoutVersionId") REFERENCES "LayoutVersion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LayoutAisle" ADD CONSTRAINT "LayoutAisle_layoutVersionId_fkey" FOREIGN KEY ("layoutVersionId") REFERENCES "LayoutVersion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LayoutAislePoint" ADD CONSTRAINT "LayoutAislePoint_aisleId_fkey" FOREIGN KEY ("aisleId") REFERENCES "LayoutAisle"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Seat" ADD CONSTRAINT "Seat_layoutVersionId_auditoriumId_fkey" FOREIGN KEY ("layoutVersionId", "auditoriumId") REFERENCES "LayoutVersion"("id", "auditoriumId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Seat" ADD CONSTRAINT "Seat_rowId_fkey" FOREIGN KEY ("rowId") REFERENCES "LayoutRow"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Seat" ADD CONSTRAINT "Seat_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "SeatCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Showtime" ADD CONSTRAINT "Showtime_movieId_fkey" FOREIGN KEY ("movieId") REFERENCES "Movie"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Showtime" ADD CONSTRAINT "Showtime_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Showtime" ADD CONSTRAINT "Showtime_auditoriumId_fkey" FOREIGN KEY ("auditoriumId") REFERENCES "Auditorium"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Showtime" ADD CONSTRAINT "Showtime_layoutVersionId_auditoriumId_fkey" FOREIGN KEY ("layoutVersionId", "auditoriumId") REFERENCES "LayoutVersion"("id", "auditoriumId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Showtime" ADD CONSTRAINT "Showtime_languageId_fkey" FOREIGN KEY ("languageId") REFERENCES "Language"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ShowtimeSeat" ADD CONSTRAINT "ShowtimeSeat_showtimeId_layoutVersionId_fkey" FOREIGN KEY ("showtimeId", "layoutVersionId") REFERENCES "Showtime"("id", "layoutVersionId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ShowtimeSeat" ADD CONSTRAINT "ShowtimeSeat_seatId_layoutVersionId_auditoriumId_fkey" FOREIGN KEY ("seatId", "layoutVersionId", "auditoriumId") REFERENCES "Seat"("id", "layoutVersionId", "auditoriumId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ShowtimeSeat" ADD CONSTRAINT "ShowtimeSeat_holdId_showtimeId_fkey" FOREIGN KEY ("holdId", "showtimeId") REFERENCES "SeatHold"("id", "showtimeId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SeatHold" ADD CONSTRAINT "SeatHold_showtimeId_fkey" FOREIGN KEY ("showtimeId") REFERENCES "Showtime"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SeatHold" ADD CONSTRAINT "SeatHold_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SeatHold" ADD CONSTRAINT "SeatHold_sessionToken_fkey" FOREIGN KEY ("sessionToken") REFERENCES "Session"("sessionToken") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_showtimeId_fkey" FOREIGN KEY ("showtimeId") REFERENCES "Showtime"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_seatHoldId_fkey" FOREIGN KEY ("seatHoldId") REFERENCES "SeatHold"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_couponId_fkey" FOREIGN KEY ("couponId") REFERENCES "Coupon"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingItem" ADD CONSTRAINT "BookingItem_bookingId_showtimeId_fkey" FOREIGN KEY ("bookingId", "showtimeId") REFERENCES "Booking"("id", "showtimeId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingItem" ADD CONSTRAINT "BookingItem_showtimeId_seatId_fkey" FOREIGN KEY ("showtimeId", "seatId") REFERENCES "ShowtimeSeat"("showtimeId", "seatId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Refund" ADD CONSTRAINT "Refund_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "Payment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Ticket" ADD CONSTRAINT "Ticket_bookingItemId_fkey" FOREIGN KEY ("bookingItemId") REFERENCES "BookingItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FoodItem" ADD CONSTRAINT "FoodItem_cinemaId_fkey" FOREIGN KEY ("cinemaId") REFERENCES "Cinema"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FoodOrder" ADD CONSTRAINT "FoodOrder_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FoodOrder" ADD CONSTRAINT "FoodOrder_cinemaId_fkey" FOREIGN KEY ("cinemaId") REFERENCES "Cinema"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FoodOrder" ADD CONSTRAINT "FoodOrder_showtimeId_fkey" FOREIGN KEY ("showtimeId") REFERENCES "Showtime"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FoodOrder" ADD CONSTRAINT "FoodOrder_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FoodOrderItem" ADD CONSTRAINT "FoodOrderItem_foodOrderId_fkey" FOREIGN KEY ("foodOrderId") REFERENCES "FoodOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FoodOrderItem" ADD CONSTRAINT "FoodOrderItem_foodItemId_fkey" FOREIGN KEY ("foodItemId") REFERENCES "FoodItem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Review" ADD CONSTRAINT "Review_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Review" ADD CONSTRAINT "Review_movieId_fkey" FOREIGN KEY ("movieId") REFERENCES "Movie"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Favourite" ADD CONSTRAINT "Favourite_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Favourite" ADD CONSTRAINT "Favourite_movieId_fkey" FOREIGN KEY ("movieId") REFERENCES "Movie"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Favourite" ADD CONSTRAINT "Favourite_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Event" ADD CONSTRAINT "Event_eventVenueId_fkey" FOREIGN KEY ("eventVenueId") REFERENCES "EventVenue"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Domain checks not yet expressible in Prisma Schema Language.
ALTER TABLE "Auditorium"
  ADD CONSTRAINT "Auditorium_exactly_one_venue_check"
  CHECK (num_nonnulls("cinemaId", "eventVenueId") = 1);

ALTER TABLE "LayoutVersion"
  ADD CONSTRAINT "LayoutVersion_positive_dimensions_check"
  CHECK (
    "version" > 0
    AND "widthMeters" > 0
    AND "depthMeters" > 0
    AND "heightMeters" > 0
    AND "screenWidthMeters" > 0
    AND "screenHeightMeters" > 0
  ),
  ADD CONSTRAINT "LayoutVersion_screen_geometry_check"
  CHECK (
    ("screenGeometry" = 'FLAT' AND "screenCurvatureRadiusMeters" IS NULL AND "screenArcDegrees" IS NULL)
    OR
    ("screenGeometry" IN ('CURVED', 'PANORAMIC')
      AND "screenCurvatureRadiusMeters" > 0
      AND "screenArcDegrees" > 0
      AND "screenArcDegrees" <= 180)
  );

ALTER TABLE "LayoutRow"
  ADD CONSTRAINT "LayoutRow_nonnegative_elevation_check"
  CHECK ("sortOrder" >= 0 AND "elevationYMeters" >= 0);

ALTER TABLE "LayoutAisle"
  ADD CONSTRAINT "LayoutAisle_positive_width_check"
  CHECK ("widthMeters" > 0);

ALTER TABLE "LayoutAislePoint"
  ADD CONSTRAINT "LayoutAislePoint_nonnegative_sort_order_check"
  CHECK ("sortOrder" >= 0);

ALTER TABLE "Seat"
  ADD CONSTRAINT "Seat_positive_number_and_nonnegative_height_check"
  CHECK ("seatNumber" > 0 AND "positionYMeters" >= 0 AND "positionZMeters" >= 0);

ALTER TABLE "Showtime"
  ADD CONSTRAINT "Showtime_one_content_target_check"
  CHECK (num_nonnulls("movieId", "eventId") = 1),
  ADD CONSTRAINT "Showtime_valid_time_and_price_check"
  CHECK ("endsAt" > "startsAt" AND "basePriceMinor" >= 0);

ALTER TABLE "ShowtimeSeat"
  ADD CONSTRAINT "ShowtimeSeat_nonnegative_price_check"
  CHECK ("priceMinor" >= 0),
  ADD CONSTRAINT "ShowtimeSeat_hold_state_check"
  CHECK (("status" = 'HELD') = ("holdId" IS NOT NULL));

ALTER TABLE "SeatHold"
  ADD CONSTRAINT "SeatHold_has_owner_check"
  CHECK ("userId" IS NOT NULL OR "sessionToken" IS NOT NULL),
  ADD CONSTRAINT "SeatHold_expiry_after_creation_check"
  CHECK ("expiresAt" > "createdAt");

ALTER TABLE "Booking"
  ADD CONSTRAINT "Booking_amounts_check"
  CHECK (
    "subtotalMinor" >= 0
    AND "discountMinor" >= 0
    AND "discountMinor" <= "subtotalMinor"
    AND "totalMinor" = "subtotalMinor" - "discountMinor"
  );

ALTER TABLE "BookingItem"
  ADD CONSTRAINT "BookingItem_nonnegative_price_check"
  CHECK ("unitPriceMinor" >= 0);

ALTER TABLE "Payment"
  ADD CONSTRAINT "Payment_nonnegative_amount_check"
  CHECK ("amountMinor" >= 0);

ALTER TABLE "Refund"
  ADD CONSTRAINT "Refund_positive_amount_check"
  CHECK ("amountMinor" > 0);

ALTER TABLE "FoodItem"
  ADD CONSTRAINT "FoodItem_nonnegative_price_check"
  CHECK ("priceMinor" >= 0);

ALTER TABLE "FoodOrder"
  ADD CONSTRAINT "FoodOrder_nonnegative_subtotal_check"
  CHECK ("subtotalMinor" >= 0);

ALTER TABLE "FoodOrderItem"
  ADD CONSTRAINT "FoodOrderItem_quantity_and_price_check"
  CHECK ("quantity" > 0 AND "unitPriceMinor" >= 0);

ALTER TABLE "Coupon"
  ADD CONSTRAINT "Coupon_valid_window_and_redemption_check"
  CHECK (
    "endsAt" > "startsAt"
    AND "redeemedCount" >= 0
    AND ("maxRedemptions" IS NULL OR "maxRedemptions" > 0)
    AND ("maxRedemptions" IS NULL OR "redeemedCount" <= "maxRedemptions")
  ),
  ADD CONSTRAINT "Coupon_discount_shape_check"
  CHECK (
    ("discountType" = 'PERCENTAGE'
      AND "amountOffMinor" IS NULL
      AND "percentageBasisPoints" BETWEEN 1 AND 10000
      AND "currency" IS NULL)
    OR
    ("discountType" = 'FIXED_AMOUNT'
      AND "amountOffMinor" > 0
      AND "percentageBasisPoints" IS NULL
      AND "currency" IS NOT NULL)
  );

ALTER TABLE "Review"
  ADD CONSTRAINT "Review_rating_range_check"
  CHECK ("rating" BETWEEN 1 AND 5);

ALTER TABLE "Favourite"
  ADD CONSTRAINT "Favourite_exactly_one_target_check"
  CHECK (num_nonnulls("movieId", "eventId") = 1);

CREATE UNIQUE INDEX "Favourite_userId_movieId_unique"
  ON "Favourite"("userId", "movieId")
  WHERE "movieId" IS NOT NULL;

CREATE UNIQUE INDEX "Favourite_userId_eventId_unique"
  ON "Favourite"("userId", "eventId")
  WHERE "eventId" IS NOT NULL;

ALTER TABLE "Event"
  ADD CONSTRAINT "Event_valid_window_check"
  CHECK ("startsAt" IS NULL OR "endsAt" IS NULL OR "endsAt" > "startsAt");
