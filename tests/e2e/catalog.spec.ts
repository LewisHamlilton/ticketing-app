import { expect, test } from "@playwright/test";

test("movie search, filters, detail and local showtime booking navigation work", async ({
  page,
}) => {
  await page.goto("/movies?q=Asteria&city=singapore");
  await expect(
    page.getByRole("heading", { name: "Explore movies" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Explore Asteria: The Final Signal" }),
  ).toBeVisible();
  await page.getByLabel("Language").first().selectOption("en");
  await page.getByLabel("Availability").first().selectOption("now");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page).toHaveURL(/language=en/);
  await expect(page).toHaveURL(/status=now/);
  await expect(
    page.getByRole("link", { name: "Explore Asteria: The Final Signal" }),
  ).toBeVisible();
  await page.getByLabel("Genre").first().selectOption("adventure");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page).toHaveURL(/genre=adventure/);
  await expect(
    page.getByRole("link", { name: "Explore Asteria: The Final Signal" }),
  ).toBeVisible();
  await page.goto(
    "/movies/asteria-the-final-signal?city=singapore&date=2026-12-20",
  );
  await expect(
    page.getByRole("heading", { name: "Asteria: The Final Signal" }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Synopsis" })).toBeVisible();
  await page
    .getByRole("link", { name: /Select .* at Marina Screenhouse/ })
    .first()
    .click();
  await expect(page.getByText("Booking preview")).toBeVisible();
  await expect(
    page.getByText(/Seat selection alone does not reserve seats/).first(),
  ).toBeVisible();
});

test("cinema date selection and category navigation are functional", async ({
  page,
}) => {
  await page.goto("/cinemas?city=singapore&date=2026-12-20");
  await expect(page.getByRole("heading", { name: "Cinemas" })).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Marina Screenhouse" }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("navigation", { name: "Select showtime date" })
      .getByRole("link", { name: /Sun, Dec 20/ }),
  ).toHaveAttribute("aria-current", "date");
  await page.getByRole("link", { name: "Marina Screenhouse" }).click();
  await expect(
    page.getByRole("heading", { name: "Marina Screenhouse" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Asteria: The Final Signal" }),
  ).toBeVisible();
  await page
    .getByRole("navigation", { name: "Main navigation" })
    .getByRole("link", { name: "Movies", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Explore movies" }),
  ).toBeVisible();
  await page.goto("/movies?status=coming&city=singapore");
  await expect(
    page.getByRole("link", { name: "Explore Orbit of Glass" }),
  ).toBeVisible();
});

test("projection format filters use locally scheduled cinema showtimes", async ({
  page,
}) => {
  await page.goto("/movies?city=mumbai&format=PREMIUM_LARGE_FORMAT");
  await expect(
    page.getByRole("link", { name: "Explore The Monsoon Letters" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Explore Orbit of Glass" }),
  ).toHaveCount(0);
});

test("live TMDB search and details render when a server token is configured", async ({
  page,
}) => {
  test.skip(!process.env.TMDB_API_KEY, "TMDB read token is not configured");
  await page.goto("/movies?q=Fight%20Club&city=singapore");
  const fightClub = page
    .getByRole("link", { name: "Explore Fight Club", exact: true })
    .first();
  await expect(fightClub).toBeVisible();
  const poster = fightClub.locator("img");
  await expect(poster).toBeVisible();
  await expect
    .poll(() =>
      poster.evaluate((image) => (image as HTMLImageElement).naturalWidth),
    )
    .toBeGreaterThan(0);
  await fightClub.click();
  await expect(page.getByRole("heading", { name: "Fight Club" })).toBeVisible();
  const backdrop = page.locator('img[alt=""]').first();
  await expect(backdrop).toBeVisible();
  await expect
    .poll(() =>
      backdrop.evaluate((image) => (image as HTMLImageElement).naturalWidth),
    )
    .toBeGreaterThan(0);
  const detailPoster = page.locator('img[alt="Fight Club poster"]');
  await expect(detailPoster).toBeVisible();
  await expect
    .poll(() =>
      detailPoster.evaluate(
        (image) => (image as HTMLImageElement).naturalWidth,
      ),
    )
    .toBeGreaterThan(0);
  await expect(page.getByText(/TMDB [0-9]+\.[0-9]/).first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Watch trailer" })).toBeVisible();
  await page.getByText("Play trailer").click();
  await expect(
    page.locator('iframe[title="Fight Club official trailer"]'),
  ).toHaveAttribute("src", /youtube-nocookie\.com\/embed\/[A-Za-z0-9_-]{11}/);
});

test("homepage uses live regional now-playing titles instead of seeded demo movies", async ({
  page,
}) => {
  test.skip(!process.env.TMDB_API_KEY, "TMDB read token is not configured");
  await page.goto("/?city=singapore");
  const section = page.locator("#now-showing");
  await expect(
    section.getByRole("heading", { name: "Now showing" }),
  ).toBeVisible();
  await expect(section.getByText(/Live TMDB now-playing titles/)).toBeVisible();
  await expect(
    section.getByRole("link", { name: /^Explore / }).first(),
  ).toBeVisible();
  await expect(section.getByText("Demo listing")).toHaveCount(0);
  await expect(
    page.getByText(/Only CineView database showtimes are bookable/),
  ).toBeVisible();
});

test("discovery layouts fit mobile, tablet, and desktop widths with labeled controls", async ({
  page,
}) => {
  for (const width of [390, 768, 1280]) {
    await page.setViewportSize({ width, height: 860 });
    await page.goto("/movies?city=singapore");
    await expect(
      page.getByRole("heading", { name: "Explore movies" }),
    ).toBeVisible();
    await expect(page.getByRole("search")).toBeVisible();
    await page.getByLabel("Genre").focus();
    await page.keyboard.press("Tab");
    await expect(page.getByLabel("Language")).toBeFocused();
    const widths = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      content: document.documentElement.scrollWidth,
    }));
    expect(widths.content).toBeLessThanOrEqual(widths.viewport + 1);
  }
});

test("2D seat selection, pricing, server availability checks, and invalid IDs work", async ({
  page,
  request,
}) => {
  const showtimeId = "showtime-demo-sg-001";
  const initial = await request.get(`/api/showtimes/${showtimeId}/seats`);
  expect(initial.ok()).toBe(true);
  expect(initial.headers()["cache-control"]).toContain("no-store");
  const initialData = (await initial.json()) as {
    currency: string;
    layout: {
      seats: { id: string; code: string; status: string; priceMinor: string }[];
    };
  };
  const premiumSeat = initialData.layout.seats.find(
    (seat) => seat.code === "A05" && seat.status === "AVAILABLE",
  );
  const nextSeat = initialData.layout.seats.find(
    (seat) => seat.code === "A06" && seat.status === "AVAILABLE",
  );
  expect(premiumSeat).toBeDefined();
  expect(nextSeat).toBeDefined();
  if (!premiumSeat || !nextSeat) return;

  await page.goto(`/booking?showtimeId=${showtimeId}`);
  await expect(
    page.getByRole("heading", { name: "Select seats" }),
  ).toBeVisible();
  const a05 = page.getByRole("button", {
    name: /Seat A05, Premium, available/,
  });
  const a06 = page.getByRole("button", {
    name: /Seat A06, Premium, available/,
  });

  await a05.click();
  await expect(
    page.getByRole("heading", { name: "Selected seats (1)" }),
  ).toBeVisible();
  await expect(
    page
      .getByLabel("Price breakdown")
      .getByText(/20\.00/)
      .first(),
  ).toBeVisible();
  await a05.click();
  await expect(
    page.getByRole("heading", { name: "Selected seats (0)" }),
  ).toBeVisible();
  await expect(
    page.getByLabel("Price breakdown").getByText(/0\.00/).first(),
  ).toBeVisible();

  await page.getByLabel("Ticket quantity").selectOption("1");
  await a05.click();
  await a06.click();
  await expect(
    page.getByRole("alert").getByText(/Choose no more than 1 seat/),
  ).toBeVisible();
  await a05.click();
  await page.getByLabel("Ticket quantity").selectOption("2");
  await a05.click();
  await a06.click();

  await page.getByRole("tab", { name: /3D view/ }).click();
  await expect(
    page.getByRole("button", { name: "Use 2D seat map" }),
  ).toBeVisible();
  await page.getByRole("tab", { name: "2D seat map" }).click();
  await expect(
    page.getByRole("heading", { name: "Selected seats (2)" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "View from this seat" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: /View from A06 · Simulation/ }),
  ).toBeVisible();
  await page.getByRole("tab", { name: "2D seat map" }).click();
  await expect(
    page.getByRole("heading", { name: "Selected seats (2)" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Recheck availability" }).click();
  await expect(
    page.getByRole("status").getByText(/does not hold or reserve/),
  ).toBeVisible();

  const invalidResponse = await request.post(
    `/api/showtimes/${showtimeId}/seats`,
    {
      data: { seatIds: [premiumSeat.id, "seat-id-that-does-not-exist"] },
    },
  );
  expect(invalidResponse.status()).toBe(409);
  const invalidBody = (await invalidResponse.json()) as {
    valid: boolean;
    held: boolean;
    invalidSeatIds: string[];
  };
  expect(invalidBody).toMatchObject({ valid: false, held: false });
  expect(invalidBody.invalidSeatIds).toContain("seat-id-that-does-not-exist");

  const malformedResponse = await request.post(
    `/api/showtimes/${showtimeId}/seats`,
    {
      data: { seatIds: [premiumSeat.id, premiumSeat.id] },
    },
  );
  expect(malformedResponse.status()).toBe(400);

  for (const width of [390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`/booking?showtimeId=${showtimeId}`);
    await expect(
      page.getByRole("heading", { name: "Select seats" }),
    ).toBeVisible();
    await expect(
      page.getByRole("slider", { name: "Seat map zoom" }),
    ).toBeVisible();
    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      content: document.documentElement.scrollWidth,
    }));
    expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport + 1);
  }
});

test("recommendations heatmap both maps and confirms replacing existing seats", async ({
  page,
}) => {
  await page.goto("/booking?showtimeId=showtime-demo-sg-001");
  await page.getByLabel("Ticket quantity").selectOption("2");
  await page
    .getByLabel(/Seat A/)
    .first()
    .click();
  await page.getByRole("button", { name: /Find Best Seats/ }).click();
  await expect(
    page.getByRole("alertdialog", { name: "Replace seat selection" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Selected seats (1)" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Keep current seats" }).click();
  await expect(
    page.getByRole("heading", { name: "Selected seats (1)" }),
  ).toBeVisible();
  await page.getByRole("button", { name: /Find Best Seats/ }).click();
  await page.getByRole("button", { name: "Replace selection" }).click();
  await expect(
    page.getByRole("heading", { name: "Selected seats (2)" }),
  ).toBeVisible();
  await page.getByRole("tab", { name: "3D view" }).click();
  await expect(
    page.getByTestId("auditorium-canvas").locator("canvas"),
  ).toBeVisible();
  await expect(page.getByText(/Heatmap and scores/)).toBeVisible();
});
