import { test, expect } from "@playwright/test";
import { clerk, setupClerkTestingToken } from "@clerk/testing/playwright";
import { createClerkClient } from "@clerk/backend";
test("studio to demo ticket", async ({ page }) => {
  test.skip(
    !process.env.STUDIO_TEST_USER_ID,
    "Dedicated development account required",
  );
  test.setTimeout(90000);
  page.setDefaultTimeout(9000);
  const user = await createClerkClient({
    secretKey: process.env.CLERK_SECRET_KEY,
  }).users.getUser(process.env.STUDIO_TEST_USER_ID!);
  await setupClerkTestingToken({ page });
  await page.goto("/");
  await clerk.signIn({
    page,
    emailAddress: user.primaryEmailAddress!.emailAddress,
  });
  await page.goto("/bookings");
  await expect(page.getByText("My dashboard", { exact: true })).toBeVisible();
  await page.goto("/admin?tab=Auditoriums");
  const create = page.locator("form").first();
  const name = "Studio " + Date.now();
  await create.locator("[name=name]").fill(name);
  await create.locator("[name=code]").fill(name.replace(" ", ""));
  await create.getByText("Add new").click();
  const click = async (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await click("Save draft");
  await expect(
    page.getByText(/Open copy/).filter({ hasText: name }),
  ).toHaveCount(1);
  await click("Publish version");
  await expect(
    page.getByText(/PUBLISHED/).filter({ hasText: name }),
  ).toHaveCount(1);
  await page.getByRole("link", { name: "Schedule", exact: true }).click();
  await page
    .locator("[name=version]")
    .selectOption({ label: name + " · Studio v2" });
  await page
    .locator("[name=start]")
    .fill(new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 16));
  await click("Schedule show");
  await page.getByText("Open seat map →").click();
  await page.getByRole("button", { name: /Find Best Seats/ }).click();
  await click("Hold seats for checkout");
  await click("Continue to checkout");
  await click("Continue");
  await click("Continue");
  await click("Review total");
  await click("Create payment order");
  await page.getByRole("button", { name: /Complete demo payment/ }).click();
  await expect(page.getByText("You’re all set")).toBeVisible();
});
