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
  await page.getByLabel("Language").selectOption("en");
  await page.getByLabel("Availability").selectOption("now");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page).toHaveURL(/language=en/);
  await expect(page).toHaveURL(/status=now/);
  await expect(
    page.getByRole("link", { name: "Explore Asteria: The Final Signal" }),
  ).toBeVisible();
  await page.getByLabel("Genre").selectOption("adventure");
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
    page.getByText(/Seat selection, seat holds, checkout/),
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
