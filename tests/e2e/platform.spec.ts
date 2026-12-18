import { expect, test } from "@playwright/test";

test("global search covers seeded events and offers", async ({ page }) => {
  await page.goto("/search?q=Laugh%20Lab%20Live&city=singapore");
  await expect(page.getByRole("heading", { name: "Search" })).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Laugh Lab Live/ }),
  ).toBeVisible();
  await page.goto("/offers?city=singapore");
  await expect(
    page.getByRole("heading", { name: "Offers and promotions" }),
  ).toBeVisible();
  await expect(page.getByText("WELCOME-DEMO")).toBeVisible();
});

test("experience categories and event details lead to booking choices", async ({
  page,
}) => {
  await page.goto("/comedy?city=singapore");
  await expect(
    page.getByRole("heading", { name: "Comedy shows" }),
  ).toBeVisible();
  await page.getByRole("link", { name: /Laugh Lab Live/ }).click();
  await expect(
    page.getByRole("heading", { name: "Laugh Lab Live" }),
  ).toBeVisible();
  await expect(page.getByText(/General admission/)).toBeVisible();
  await expect(page.getByText(/DEMO FLOW/)).toBeVisible();
});

test("assigned-seating events reuse venue layouts and the seat booking route", async ({
  page,
}) => {
  await page.goto("/events/neon-nights-live-sessions");
  await expect(
    page.getByRole("heading", { name: "Neon Nights: Live Sessions" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Choose seats" }).click();
  await expect(
    page.getByRole("heading", { name: "Neon Nights: Live Sessions" }),
  ).toBeVisible();
  await expect(page.getByText("Riverfront Arts Hall").first()).toBeVisible();
  await expect(
    page.getByText(/Seat selection alone does not reserve seats/).first(),
  ).toBeVisible();
});

test("new customer utility routes are linked in the site footer", async ({
  page,
}) => {
  await page.goto("/");
  const footer = page.locator("footer");
  await expect(
    footer.getByRole("link", { name: "Customer support" }),
  ).toHaveAttribute("href", "/support");
  await expect(
    footer.getByRole("link", { name: "Gift vouchers" }),
  ).toHaveAttribute("href", "/gift-vouchers");
  await expect(
    footer.getByRole("link", { name: "Notifications" }),
  ).toHaveAttribute("href", "/notifications");
  await expect(
    footer.getByRole("link", { name: "Organizer studio" }),
  ).toHaveAttribute("href", "/organizer/studio");
});
