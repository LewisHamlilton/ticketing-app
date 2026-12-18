import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is required to seed the database.");
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

const seedInstant = new Date("2026-12-16T00:00:00.000Z");

const cities = [
  {
    id: "city-singapore",
    name: "Singapore",
    slug: "singapore",
    region: "Central Region",
    countryCode: "SG",
    timezone: "Asia/Singapore",
  },
  {
    id: "city-mumbai",
    name: "Mumbai",
    slug: "mumbai",
    region: "Maharashtra",
    countryCode: "IN",
    timezone: "Asia/Kolkata",
  },
  {
    id: "city-bengaluru",
    name: "Bengaluru",
    slug: "bengaluru",
    region: "Karnataka",
    countryCode: "IN",
    timezone: "Asia/Kolkata",
  },
];

const languages = [
  {
    id: "language-en",
    code: "en",
    englishName: "English",
    nativeName: "English",
  },
  { id: "language-hi", code: "hi", englishName: "Hindi", nativeName: "हिन्दी" },
  { id: "language-ta", code: "ta", englishName: "Tamil", nativeName: "தமிழ்" },
  { id: "language-kn", code: "kn", englishName: "Kannada", nativeName: "ಕನ್ನಡ" },
];

const genres = [
  { id: "genre-adventure", name: "Adventure", slug: "adventure" },
  { id: "genre-drama", name: "Drama", slug: "drama" },
  {
    id: "genre-science-fiction",
    name: "Science Fiction",
    slug: "science-fiction",
  },
  { id: "genre-thriller", name: "Thriller", slug: "thriller" },
];

const categories = [
  {
    id: "category-standard",
    code: "STANDARD",
    name: "Standard",
    priceAdjustmentMinor: 0n,
    colorHex: "#8b91a8",
  },
  {
    id: "category-premium",
    code: "PREMIUM",
    name: "Premium",
    priceAdjustmentMinor: 500n,
    colorHex: "#f2b84b",
  },
  {
    id: "category-wheelchair",
    code: "ACCESSIBLE",
    name: "Accessible",
    priceAdjustmentMinor: 0n,
    colorHex: "#71cbb5",
    isAccessible: true,
  },
  {
    id: "category-vip",
    code: "VIP",
    name: "VIP",
    priceAdjustmentMinor: 1500n,
    colorHex: "#c897f5",
  },
];

const cinemas = [
  {
    id: "cinema-marina",
    cityId: "city-singapore",
    name: "Marina Screenhouse",
    slug: "marina-screenhouse",
    address: "8 Bayfront Avenue",
    postalCode: "018956",
    timezone: "Asia/Singapore",
    latitude: "1.2834",
    longitude: "103.8607",
  },
  {
    id: "cinema-mumbai-central",
    cityId: "city-mumbai",
    name: "Mumbai Central Cinema",
    slug: "mumbai-central-cinema",
    address: "12 Dr. D. N. Road",
    postalCode: "400001",
    timezone: "Asia/Kolkata",
    latitude: "18.9388",
    longitude: "72.8354",
  },
  {
    id: "cinema-bengaluru-garden",
    cityId: "city-bengaluru",
    name: "Garden City Screens",
    slug: "garden-city-screens",
    address: "44 Residency Road",
    postalCode: "560025",
    timezone: "Asia/Kolkata",
    latitude: "12.9668",
    longitude: "77.6068",
  },
];

const cinemaFacilities = [
  { cinemaId: "cinema-marina", type: "PARKING" as const },
  { cinemaId: "cinema-marina", type: "FOOD_AND_BEVERAGE" as const },
  { cinemaId: "cinema-marina", type: "ACCESSIBLE_ENTRY" as const },
  { cinemaId: "cinema-marina", type: "WHEELCHAIR_SEATING" as const },
  { cinemaId: "cinema-mumbai-central", type: "PUBLIC_TRANSIT" as const },
  { cinemaId: "cinema-mumbai-central", type: "FOOD_AND_BEVERAGE" as const },
  { cinemaId: "cinema-mumbai-central", type: "RECLINER_SEATING" as const },
  { cinemaId: "cinema-bengaluru-garden", type: "PARKING" as const },
  { cinemaId: "cinema-bengaluru-garden", type: "ACCESSIBLE_ENTRY" as const },
  { cinemaId: "cinema-bengaluru-garden", type: "RESTROOM" as const },
];

const eventVenue = {
  id: "event-venue-riverfront",
  cityId: "city-singapore",
  name: "Riverfront Arts Hall",
  slug: "riverfront-arts-hall",
  address: "3 Esplanade Drive",
  timezone: "Asia/Singapore",
  latitude: "1.2897",
  longitude: "103.8558",
  isAccessible: true,
};

type AuditoriumSeed = {
  id: string;
  code: string;
  name: string;
  format:
    | "STANDARD"
    | "PREMIUM_LARGE_FORMAT"
    | "IMMERSIVE_AUDIO"
    | "PANORAMIC"
    | "EVENT";
  cinemaId?: string;
  eventVenueId?: string;
  rows: number;
  seatsPerRow: number;
  width: string;
  depth: string;
  height: string;
  screenGeometry: "FLAT" | "CURVED" | "PANORAMIC";
  screenWidth: string;
  screenHeight: string;
  screenRadius?: string;
  screenArc?: string;
};

const auditoriums: AuditoriumSeed[] = [
  {
    id: "auditorium-marina-a",
    code: "SG-MAR-A",
    name: "Harbour Hall",
    format: "STANDARD",
    cinemaId: "cinema-marina",
    rows: 5,
    seatsPerRow: 10,
    width: "14.000",
    depth: "20.000",
    height: "8.000",
    screenGeometry: "FLAT",
    screenWidth: "10.000",
    screenHeight: "4.200",
  },
  {
    id: "auditorium-marina-b",
    code: "SG-MAR-B",
    name: "Constellation",
    format: "IMMERSIVE_AUDIO",
    cinemaId: "cinema-marina",
    rows: 6,
    seatsPerRow: 12,
    width: "16.000",
    depth: "22.000",
    height: "9.000",
    screenGeometry: "CURVED",
    screenWidth: "13.000",
    screenHeight: "5.500",
    screenRadius: "13.000",
    screenArc: "82.000",
  },
  {
    id: "auditorium-mumbai-a",
    code: "IN-MUM-A",
    name: "Monsoon Premier",
    format: "PREMIUM_LARGE_FORMAT",
    cinemaId: "cinema-mumbai-central",
    rows: 6,
    seatsPerRow: 12,
    width: "16.000",
    depth: "22.000",
    height: "9.000",
    screenGeometry: "CURVED",
    screenWidth: "13.000",
    screenHeight: "5.500",
    screenRadius: "12.500",
    screenArc: "88.000",
  },
  {
    id: "auditorium-bengaluru-a",
    code: "IN-BLR-A",
    name: "Panorama One",
    format: "PANORAMIC",
    cinemaId: "cinema-bengaluru-garden",
    rows: 5,
    seatsPerRow: 10,
    width: "15.000",
    depth: "21.000",
    height: "8.500",
    screenGeometry: "PANORAMIC",
    screenWidth: "14.000",
    screenHeight: "4.800",
    screenRadius: "9.000",
    screenArc: "150.000",
  },
  {
    id: "auditorium-riverfront-a",
    code: "SG-RIV-A",
    name: "Lantern Hall",
    format: "EVENT",
    eventVenueId: eventVenue.id,
    rows: 4,
    seatsPerRow: 8,
    width: "12.000",
    depth: "16.000",
    height: "7.000",
    screenGeometry: "FLAT",
    screenWidth: "8.000",
    screenHeight: "3.500",
  },
];

const movies = [
  {
    id: "movie-asteria",
    title: "Asteria: The Final Signal",
    originalTitle: "Asteria: The Final Signal",
    slug: "asteria-the-final-signal",
    posterPath: "/images/movies/asteria-hero.jpg",
    backdropPath: "/images/movies/asteria-hero.jpg",
    synopsis:
      "A remote observatory receives a signal that changes its crew's course.",
    runtimeMinutes: 128,
    releaseDate: new Date("2026-11-06T00:00:00.000Z"),
    certificate: "PG-13",
    originalLanguageId: "language-en",
    genreIds: ["genre-adventure", "genre-science-fiction"],
    languageIds: ["language-en", "language-hi"],
  },
  {
    id: "movie-monsoon",
    title: "The Monsoon Letters",
    originalTitle: "The Monsoon Letters",
    slug: "the-monsoon-letters",
    posterPath: "/images/movies/monsoon-letters.jpg",
    backdropPath: "/images/movies/monsoon-letters.jpg",
    synopsis:
      "Two siblings piece together a family story through letters found after the rains.",
    runtimeMinutes: 116,
    releaseDate: new Date("2026-10-23T00:00:00.000Z"),
    certificate: "PG",
    originalLanguageId: "language-hi",
    genreIds: ["genre-drama"],
    languageIds: ["language-hi", "language-en"],
  },
  {
    id: "movie-glass-orbit",
    title: "Orbit of Glass",
    originalTitle: "Orbit of Glass",
    slug: "orbit-of-glass",
    posterPath: "/images/movies/orbit-of-glass.jpg",
    backdropPath: "/images/movies/orbit-of-glass.jpg",
    synopsis: "An engineer races to repair a habitat before its orbit decays.",
    runtimeMinutes: 134,
    releaseDate: new Date("2026-12-20T00:00:00.000Z"),
    certificate: "PG-13",
    originalLanguageId: "language-en",
    genreIds: ["genre-science-fiction", "genre-thriller"],
    languageIds: ["language-en", "language-ta"],
  },
];

const showtimes = [
  {
    referenceCode: "DEMO-SG-001",
    auditoriumId: "auditorium-marina-a",
    movieId: "movie-asteria",
    languageId: "language-en",
    startsAt: "2026-12-20T05:00:00.000Z",
    currency: "SGD",
    basePriceMinor: 1500n,
  },
  {
    referenceCode: "DEMO-SG-002",
    auditoriumId: "auditorium-marina-a",
    movieId: "movie-monsoon",
    languageId: "language-hi",
    startsAt: "2026-12-20T09:00:00.000Z",
    currency: "SGD",
    basePriceMinor: 1400n,
  },
  {
    referenceCode: "DEMO-SG-003",
    auditoriumId: "auditorium-marina-b",
    movieId: "movie-glass-orbit",
    languageId: "language-en",
    startsAt: "2026-12-20T12:30:00.000Z",
    currency: "SGD",
    basePriceMinor: 2400n,
  },
  {
    referenceCode: "DEMO-MUM-001",
    auditoriumId: "auditorium-mumbai-a",
    movieId: "movie-monsoon",
    languageId: "language-hi",
    startsAt: "2026-12-20T07:30:00.000Z",
    currency: "INR",
    basePriceMinor: 25000n,
  },
  {
    referenceCode: "DEMO-MUM-002",
    auditoriumId: "auditorium-mumbai-a",
    movieId: "movie-asteria",
    languageId: "language-en",
    startsAt: "2026-12-20T12:00:00.000Z",
    currency: "INR",
    basePriceMinor: 30000n,
  },
  {
    referenceCode: "DEMO-BLR-001",
    auditoriumId: "auditorium-bengaluru-a",
    movieId: "movie-glass-orbit",
    languageId: "language-en",
    startsAt: "2026-12-20T09:00:00.000Z",
    currency: "INR",
    basePriceMinor: 28000n,
  },
  {
    referenceCode: "DEMO-SG-EVT-001",
    auditoriumId: "auditorium-riverfront-a",
    eventId: "event-neon-nights",
    languageId: "language-en",
    startsAt: "2026-12-20T13:00:00.000Z",
    currency: "SGD",
    basePriceMinor: 4500n,
  },
];

async function main() {
  for (const city of cities) {
    await prisma.city.upsert({
      where: { slug: city.slug },
      create: city,
      update: city,
    });
  }

  for (const language of languages) {
    await prisma.language.upsert({
      where: { code: language.code },
      create: language,
      update: language,
    });
  }

  for (const genre of genres) {
    await prisma.genre.upsert({
      where: { slug: genre.slug },
      create: genre,
      update: genre,
    });
  }

  for (const category of categories) {
    await prisma.seatCategory.upsert({
      where: { code: category.code },
      create: category,
      update: category,
    });
  }

  await prisma.user.upsert({
    where: { id: "user-demo" },
    create: {
      id: "user-demo",
      name: "CineView Demo Guest",
      email: "demo@cineview.test",
      emailVerified: seedInstant,
      createdAt: seedInstant,
      updatedAt: seedInstant,
    },
    update: { name: "CineView Demo Guest", email: "demo@cineview.test" },
  });

  for (const cinema of cinemas) {
    await prisma.cinema.upsert({
      where: { slug: cinema.slug },
      create: cinema,
      update: cinema,
    });
  }

  for (const facility of cinemaFacilities) {
    await prisma.cinemaFacility.upsert({
      where: {
        cinemaId_type: {
          cinemaId: facility.cinemaId,
          type: facility.type,
        },
      },
      create: facility,
      update: {},
    });
  }

  await prisma.eventVenue.upsert({
    where: { slug: eventVenue.slug },
    create: eventVenue,
    update: eventVenue,
  });

  for (const auditorium of auditoriums) {
    await prisma.auditorium.upsert({
      where: { code: auditorium.code },
      create: {
        id: auditorium.id,
        code: auditorium.code,
        name: auditorium.name,
        format: auditorium.format,
        cinemaId: auditorium.cinemaId,
        eventVenueId: auditorium.eventVenueId,
      },
      update: {
        name: auditorium.name,
        format: auditorium.format,
        cinemaId: auditorium.cinemaId,
        eventVenueId: auditorium.eventVenueId,
      },
    });

    const layoutId = `layout-${auditorium.id}`;
    const layoutVersionId = `${layoutId}-v1`;
    await prisma.auditoriumLayout.upsert({
      where: { id: layoutId },
      create: {
        id: layoutId,
        auditoriumId: auditorium.id,
        name: "Main configuration",
      },
      update: { auditoriumId: auditorium.id, name: "Main configuration" },
    });

    await prisma.layoutVersion.upsert({
      where: { layoutId_version: { layoutId, version: 1 } },
      create: {
        id: layoutVersionId,
        layoutId,
        auditoriumId: auditorium.id,
        version: 1,
        status: "PUBLISHED",
        widthMeters: auditorium.width,
        depthMeters: auditorium.depth,
        heightMeters: auditorium.height,
        screenGeometry: auditorium.screenGeometry,
        screenWidthMeters: auditorium.screenWidth,
        screenHeightMeters: auditorium.screenHeight,
        screenCenterXMeters: "0.000",
        screenCenterYMeters: "4.000",
        screenCenterZMeters: "0.500",
        screenCurvatureRadiusMeters: auditorium.screenRadius,
        screenArcDegrees: auditorium.screenArc,
        publishedAt: seedInstant,
        createdAt: seedInstant,
      },
      // Published versions are immutable; geometry changes require a new version.
      update: {},
    });

    for (let rowIndex = 0; rowIndex < auditorium.rows; rowIndex += 1) {
      const label = String.fromCharCode(65 + rowIndex);
      const row = await prisma.layoutRow.upsert({
        where: { layoutVersionId_label: { layoutVersionId, label } },
        create: {
          id: `${layoutVersionId}-row-${label}`,
          layoutVersionId,
          label,
          sortOrder: rowIndex,
          elevationYMeters: (0.25 + rowIndex * 0.24).toFixed(3),
          rakeDegrees: "8.000",
        },
        update: {},
      });
      for (
        let seatNumber = 1;
        seatNumber <= auditorium.seatsPerRow;
        seatNumber += 1
      ) {
        const seatsPerSide = auditorium.seatsPerRow / 2;
        const positionX =
          seatNumber <= seatsPerSide
            ? -1.15 - (seatsPerSide - seatNumber) * 0.88
            : 1.15 + (seatNumber - seatsPerSide - 1) * 0.88;
        const accessible =
          rowIndex === 0 &&
          (seatNumber === 1 || seatNumber === auditorium.seatsPerRow);
        const companion =
          rowIndex === 0 &&
          (seatNumber === 2 || seatNumber === auditorium.seatsPerRow - 1);
        const premium =
          !accessible &&
          !companion &&
          seatNumber >= Math.floor(seatsPerSide / 2) &&
          seatNumber <= Math.ceil(seatsPerSide + seatsPerSide / 2);
        const categoryId = accessible
          ? "category-wheelchair"
          : premium
            ? "category-premium"
            : "category-standard";
        const code = `${label}${String(seatNumber).padStart(2, "0")}`;

        await prisma.seat.upsert({
          where: { layoutVersionId_code: { layoutVersionId, code } },
          create: {
            id: `${layoutVersionId}-seat-${code}`,
            layoutVersionId,
            auditoriumId: auditorium.id,
            rowId: row.id,
            categoryId,
            code,
            seatNumber,
            positionXMeters: positionX.toFixed(3),
            positionYMeters: (0.25 + rowIndex * 0.24).toFixed(3),
            positionZMeters: (4.2 + rowIndex * 1.2).toFixed(3),
            rotationYDegrees: "180.000",
            isWheelchairAccessible: accessible,
            isCompanionSeat: companion,
            hasExtraLegroom: rowIndex === 0,
          },
          // Seat geometry is part of the immutable layout snapshot.
          update: {},
        });
      }
    }

    const aisleSpecs = [
      { label: "Left aisle", x: -6.2, width: 0.85, stepFree: true },
      { label: "Center aisle", x: 0, width: 1.3, stepFree: true },
      { label: "Right aisle", x: 6.2, width: 0.85, stepFree: true },
    ];
    for (const aisleSpec of aisleSpecs) {
      const aisleId = `${layoutVersionId}-aisle-${aisleSpec.label.toLowerCase().replaceAll(" ", "-")}`;
      await prisma.layoutAisle.upsert({
        where: {
          layoutVersionId_label: { layoutVersionId, label: aisleSpec.label },
        },
        create: {
          id: aisleId,
          layoutVersionId,
          label: aisleSpec.label,
          widthMeters: aisleSpec.width.toFixed(3),
          isStepFree: aisleSpec.stepFree,
          points: {
            create: [
              {
                id: `${aisleId}-point-0`,
                sortOrder: 0,
                xMeters: aisleSpec.x,
                yMeters: 0,
                zMeters: 2,
              },
              {
                id: `${aisleId}-point-1`,
                sortOrder: 1,
                xMeters: aisleSpec.x,
                yMeters: 0,
                zMeters: Number(auditorium.depth) - 1,
              },
            ],
          },
        },
        update: {},
      });
    }
  }

  for (const movie of movies) {
    const { genreIds, languageIds, ...movieData } = movie;
    await prisma.movie.upsert({
      where: { id: movie.id },
      create: {
        ...movieData,
        metadataSource: "seed-demo",
        metadataUpdatedAt: seedInstant,
        createdAt: seedInstant,
        updatedAt: seedInstant,
      },
      update: {
        title: movie.title,
        originalTitle: movie.originalTitle,
        synopsis: movie.synopsis,
        runtimeMinutes: movie.runtimeMinutes,
        releaseDate: movie.releaseDate,
        certificate: movie.certificate,
        posterPath: movie.posterPath,
        backdropPath: movie.backdropPath,
        originalLanguageId: movie.originalLanguageId,
        metadataSource: "seed-demo",
        metadataUpdatedAt: seedInstant,
      },
    });

    for (const genreId of genreIds) {
      await prisma.movieGenre.upsert({
        where: { movieId_genreId: { movieId: movie.id, genreId } },
        create: { movieId: movie.id, genreId },
        update: {},
      });
    }
    for (const languageId of languageIds) {
      await prisma.movieLanguage.upsert({
        where: {
          movieId_languageId_kind: {
            movieId: movie.id,
            languageId,
            kind: "AUDIO",
          },
        },
        create: { movieId: movie.id, languageId, kind: "AUDIO" },
        update: {},
      });
    }
  }

  const castRecords = [
    { id: "cast-asteria-lead", name: "Demo Performer A" },
    { id: "cast-monsoon-lead", name: "Demo Performer B" },
    { id: "cast-orbit-lead", name: "Demo Performer C" },
  ];
  for (const cast of castRecords) {
    await prisma.cast.upsert({
      where: { id: cast.id },
      create: cast,
      update: { name: cast.name },
    });
  }
  const crewRecords = [
    { id: "crew-asteria-director", name: "Demo Director A" },
    { id: "crew-monsoon-director", name: "Demo Director B" },
    { id: "crew-orbit-director", name: "Demo Director C" },
  ];
  for (const crew of crewRecords) {
    await prisma.crew.upsert({
      where: { id: crew.id },
      create: crew,
      update: { name: crew.name },
    });
  }
  for (const [index, movie] of movies.entries()) {
    await prisma.movieCast.upsert({
      where: {
        movieId_castId: { movieId: movie.id, castId: castRecords[index].id },
      },
      create: {
        movieId: movie.id,
        castId: castRecords[index].id,
        characterName: "Lead",
        billingOrder: 0,
      },
      update: { characterName: "Lead", billingOrder: 0 },
    });
    await prisma.movieCrew.upsert({
      where: {
        movieId_crewId_job: {
          movieId: movie.id,
          crewId: crewRecords[index].id,
          job: "Director",
        },
      },
      create: {
        movieId: movie.id,
        crewId: crewRecords[index].id,
        department: "Directing",
        job: "Director",
      },
      update: { department: "Directing" },
    });
  }

  await prisma.event.upsert({
    where: { id: "event-neon-nights" },
    create: {
      id: "event-neon-nights",
      eventVenueId: eventVenue.id,
      title: "Neon Nights: Live Sessions",
      slug: "neon-nights-live-sessions",
      description:
        "A seeded demo concert listing for testing venue and event relationships.",
      category: "LIVE_MUSIC",
      status: "PUBLISHED",
      startsAt: new Date("2026-12-20T13:00:00.000Z"),
      endsAt: new Date("2026-12-20T15:00:00.000Z"),
      createdAt: seedInstant,
      updatedAt: seedInstant,
    },
    update: {
      eventVenueId: eventVenue.id,
      status: "PUBLISHED",
      startsAt: new Date("2026-12-20T13:00:00.000Z"),
      endsAt: new Date("2026-12-20T15:00:00.000Z"),
    },
  });

  const experiences = [
    [
      "event-comedy-laugh-lab",
      "Laugh Lab Live",
      "COMEDY",
      "A late-night stand-up showcase from Singapore's rising comics.",
      "2026-12-21T12:00:00.000Z",
    ],
    [
      "event-sports-courtside",
      "Courtside Finals Night",
      "SPORTS",
      "A live indoor basketball finals watch party with fan activities.",
      "2026-12-22T12:00:00.000Z",
    ],
    [
      "event-theatre-midsummer",
      "A Midsummer Reframed",
      "THEATRE",
      "An intimate contemporary staging of Shakespeare's woodland comedy.",
      "2026-12-23T12:00:00.000Z",
    ],
    [
      "event-workshop-film",
      "Make a Short Film in a Day",
      "WORKSHOP",
      "A hands-on activity workshop for first-time filmmakers.",
      "2026-12-24T02:00:00.000Z",
    ],
  ] as const;
  for (const [id, title, category, description, starts] of experiences) {
    const start = new Date(starts),
      end = new Date(+start + 2 * 60 * 60 * 1000);
    await prisma.event.upsert({
      where: { id },
      create: {
        id,
        eventVenueId: eventVenue.id,
        title,
        slug: id.replace(/^event-/, ""),
        category,
        description,
        status: "PUBLISHED",
        startsAt: start,
        endsAt: end,
      },
      update: {
        eventVenueId: eventVenue.id,
        title,
        category,
        description,
        status: "PUBLISHED",
        startsAt: start,
        endsAt: end,
      },
    });
    await prisma.eventOccurrence.upsert({
      where: { id: id + "-ga" },
      create: {
        id: id + "-ga",
        eventId: id,
        eventVenueId: eventVenue.id,
        startsAt: start,
        endsAt: end,
        capacity: 90,
        priceMinor: 2500n,
        currency: "SGD",
      },
      update: { startsAt: start, endsAt: end, capacity: 90, priceMinor: 2500n },
    });
  }
  await prisma.eventOccurrence.upsert({
    where: { id: "event-neon-nights-ga" },
    create: {
      id: "event-neon-nights-ga",
      eventId: "event-neon-nights",
      eventVenueId: eventVenue.id,
      startsAt: new Date("2026-12-20T13:00:00.000Z"),
      endsAt: new Date("2026-12-20T15:00:00.000Z"),
      capacity: 120,
      priceMinor: 4200n,
      currency: "SGD",
    },
    update: {},
  });

  for (const showtimeSeed of showtimes) {
    const auditorium = auditoriums.find(
      (item) => item.id === showtimeSeed.auditoriumId,
    );
    if (!auditorium)
      throw new Error(`Missing auditorium seed ${showtimeSeed.auditoriumId}`);
    const layoutVersionId = `layout-${auditorium.id}-v1`;
    const startsAt = new Date(showtimeSeed.startsAt);
    const showtime = await prisma.showtime.upsert({
      where: { referenceCode: showtimeSeed.referenceCode },
      create: {
        ...showtimeSeed,
        id: `showtime-${showtimeSeed.referenceCode.toLowerCase()}`,
        auditoriumId: auditorium.id,
        layoutVersionId,
        startsAt,
        endsAt: new Date(startsAt.getTime() + 2 * 60 * 60 * 1000),
        format: auditorium.format,
        status: "SCHEDULED",
        createdAt: seedInstant,
      },
      update: {
        auditoriumId: auditorium.id,
        layoutVersionId,
        movieId: showtimeSeed.movieId,
        eventId: showtimeSeed.eventId,
        languageId: showtimeSeed.languageId,
        startsAt,
        endsAt: new Date(startsAt.getTime() + 2 * 60 * 60 * 1000),
        format: auditorium.format,
        currency: showtimeSeed.currency,
        basePriceMinor: showtimeSeed.basePriceMinor,
        status: "SCHEDULED",
      },
    });

    const seats = await prisma.seat.findMany({
      where: { layoutVersionId, isEnabled: true },
      include: { category: true },
    });
    for (const seat of seats) {
      await prisma.showtimeSeat.upsert({
        where: {
          showtimeId_seatId: { showtimeId: showtime.id, seatId: seat.id },
        },
        create: {
          showtimeId: showtime.id,
          seatId: seat.id,
          layoutVersionId,
          auditoriumId: auditorium.id,
          status: "AVAILABLE",
          priceMinor:
            showtimeSeed.basePriceMinor + seat.category.priceAdjustmentMinor,
          createdAt: seedInstant,
        },
        update: {
          layoutVersionId,
          auditoriumId: auditorium.id,
          priceMinor:
            showtimeSeed.basePriceMinor + seat.category.priceAdjustmentMinor,
        },
      });
    }
  }

  const concessionMenus = [
    {
      cinemaId: "cinema-marina",
      currency: "SGD",
      items: [
        { sku: "POPCORN-SMALL", name: "Classic popcorn", priceMinor: 650n },
        { sku: "SODA-COLA", name: "Chilled cola", priceMinor: 450n },
        { sku: "NACHOS-CHEESE", name: "Cheese nachos", priceMinor: 800n },
        { sku: "COMBO-MOVIE", name: "Movie night combo", priceMinor: 1250n },
      ],
    },
    {
      cinemaId: "cinema-mumbai-central",
      currency: "INR",
      items: [
        { sku: "POPCORN-SMALL", name: "Classic popcorn", priceMinor: 18000n },
        { sku: "SODA-COLA", name: "Chilled cola", priceMinor: 12000n },
        { sku: "NACHOS-CHEESE", name: "Cheese nachos", priceMinor: 22000n },
        { sku: "COMBO-MOVIE", name: "Movie night combo", priceMinor: 32000n },
      ],
    },
    {
      cinemaId: "cinema-bengaluru-garden",
      currency: "INR",
      items: [
        { sku: "POPCORN-SMALL", name: "Classic popcorn", priceMinor: 16000n },
        { sku: "SODA-COLA", name: "Chilled cola", priceMinor: 11000n },
        { sku: "NACHOS-CHEESE", name: "Cheese nachos", priceMinor: 20000n },
        { sku: "COMBO-MOVIE", name: "Movie night combo", priceMinor: 29000n },
      ],
    },
  ];
  for (const menu of concessionMenus) {
    for (const item of menu.items) {
      await prisma.foodItem.upsert({
        where: { cinemaId_sku: { cinemaId: menu.cinemaId, sku: item.sku } },
        create: {
          id: "food-" + menu.cinemaId + "-" + item.sku.toLowerCase(),
          cinemaId: menu.cinemaId,
          sku: item.sku,
          name: item.name,
          priceMinor: item.priceMinor,
          currency: menu.currency,
          isAvailable: true,
        },
        update: {
          name: item.name,
          priceMinor: item.priceMinor,
          currency: menu.currency,
          isAvailable: true,
        },
      });
    }
  }

  await prisma.coupon.upsert({
    where: { code: "WELCOME-DEMO" },
    create: {
      id: "coupon-welcome-demo",
      code: "WELCOME-DEMO",
      description: "Save 10% on your demo ticket and snack order.",
      discountType: "PERCENTAGE",
      percentageBasisPoints: 1000,
      startsAt: new Date("2026-01-01T00:00:00.000Z"),
      endsAt: new Date("2027-01-01T00:00:00.000Z"),
      maxRedemptions: 100,
      redeemedCount: 0,
      createdAt: seedInstant,
    },
    update: { description: "Save 10% on your demo ticket and snack order." },
  });

  await prisma.review.upsert({
    where: {
      userId_movieId: { userId: "user-demo", movieId: "movie-asteria" },
    },
    create: {
      id: "review-demo-asteria",
      userId: "user-demo",
      movieId: "movie-asteria",
      rating: 5,
      title: "Sample review",
      body: "Seeded review data for local schema exploration.",
      createdAt: seedInstant,
      updatedAt: seedInstant,
    },
    update: {
      rating: 5,
      title: "Sample review",
      body: "Seeded review data for local schema exploration.",
    },
  });
  await prisma.favourite.upsert({
    where: { id: "favourite-demo-asteria" },
    create: {
      id: "favourite-demo-asteria",
      userId: "user-demo",
      movieId: "movie-asteria",
      createdAt: seedInstant,
    },
    update: { userId: "user-demo", movieId: "movie-asteria", eventId: null },
  });
  await prisma.notification.upsert({
    where: { id: "notification-demo-welcome" },
    create: {
      id: "notification-demo-welcome",
      userId: "user-demo",
      channel: "IN_APP",
      kind: "WELCOME",
      title: "Welcome to CineView",
      body: "This is a seeded local demo notification.",
      sentAt: seedInstant,
      createdAt: seedInstant,
    },
    update: {
      title: "Welcome to CineView",
      body: "This is a seeded local demo notification.",
    },
  });
  await prisma.auditLog.upsert({
    where: { id: "audit-seed-initialized" },
    create: {
      id: "audit-seed-initialized",
      userId: "user-demo",
      action: "SEED_INITIALIZED",
      entityType: "DatabaseSeed",
      entityId: "cineview-demo-v1",
      metadata: { source: "prisma-seed", demoOnly: true },
      occurredAt: seedInstant,
    },
    update: { action: "SEED_INITIALIZED", occurredAt: seedInstant },
  });

  console.log(
    `Seeded ${cities.length} cities, ${movies.length} movies, ${cinemas.length} cinemas, ${auditoriums.length} auditoriums, and ${showtimes.length} showtimes.`,
  );
}

main()
  .catch((error: unknown) => {
    console.error("Database seed failed.", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
