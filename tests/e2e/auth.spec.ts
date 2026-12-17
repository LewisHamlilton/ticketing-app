import { setupClerkTestingToken } from "@clerk/testing/playwright";
import { expect, test } from "@playwright/test";

test("signed-out customer is sent through Clerk before protected pages", async ({
  page,
}) => {
  await setupClerkTestingToken({ page });
  await page.goto("/bookings");
  await expect(page).toHaveURL(/\/sign-in\?redirect_url=/);
  await expect(
    page.getByRole("heading", { name: "Welcome back" }),
  ).toBeVisible();
});

test("current-user API rejects requests without a Clerk session", async ({
  request,
}) => {
  const response = await request.get("/api/me");
  expect(response.status()).toBe(401);
});

test("signed-out users cannot open customer or administrator routes", async ({
  page,
}) => {
  await setupClerkTestingToken({ page });
  for (const path of [
    "/bookings",
    "/bookings/not-owned",
    "/tickets/not-owned",
    "/checkout",
    "/favourites",
    "/admin",
  ]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/sign-in\?redirect_url=/);
  }
});
