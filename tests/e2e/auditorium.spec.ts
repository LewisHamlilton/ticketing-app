import { expect, test } from "@playwright/test";

test("renders 100 to 500 seats, picks a mesh, and keeps selection after context loss", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (
      message.type() === "error" &&
      /shader error|VALIDATE_STATUS|synchronously unmount a root/i.test(
        message.text(),
      )
    ) {
      errors.push(message.text());
    }
  });
  await page.goto("/dev/auditorium");
  const metrics = page.getByTestId("engine-metrics");
  for (const count of [100, 300, 500]) {
    await page.getByLabel("Seat count").selectOption(String(count));
    await expect(metrics).toHaveText(
      /^[1-9]\d* draw calls · [1-9]\d* triangles$/,
      { timeout: 30_000 },
    );
    console.log(`${count} seats: ${await metrics.innerText()}`);
  }
  await page.getByLabel("Seat count").selectOption("100");
  await expect(metrics).toHaveText(/draw calls/);
  await page.getByRole("button", { name: "Top down" }).click();
  await expect(page.getByRole("button", { name: "Top down" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  const canvas = page.locator("[data-testid=auditorium-canvas] canvas");
  await expect(canvas).toHaveAttribute("data-motion", "ready");
  await canvas.scrollIntoViewIfNeeded();
  const bounds = (await canvas.boundingBox())!;
  const tooltip = page.getByText(/^[A-Z]\d+ · .* · available · /);
  let picked = false;
  for (let y = 0.32; y < 0.8 && !picked; y += 0.045) {
    for (let x = 0.32; x < 0.72 && !picked; x += 0.04) {
      const px = bounds.x + bounds.width * x,
        py = bounds.y + bounds.height * y;
      await page.mouse.move(px, py);
      if (await tooltip.isVisible()) {
        await page.mouse.click(px, py);
        picked = true;
      }
    }
  }
  expect(picked).toBe(true);
  await expect(page.getByText("1 selected", { exact: true })).toBeVisible();

  const previewButton = page.getByRole("button", {
    name: "View from this seat",
  });
  await expect(previewButton).toBeHidden();
  await expect(page.getByLabel("Preview seat")).toBeVisible();
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: /View from [A-Z]\d+ · Simulation/ }),
  ).toBeVisible();
  await expect(canvas).toHaveAttribute("data-motion", "ready");
  const originalSeat = await page.getByLabel("Preview seat").inputValue();
  await page.getByRole("button", { name: "Next seat" }).click();
  await expect(page.getByLabel("Preview seat")).not.toHaveValue(originalSeat);
  await page.getByRole("button", { name: "Previous seat" }).click();
  await expect(page.getByLabel("Preview seat")).toHaveValue(originalSeat);
  await page.getByLabel("Field of view").selectOption("65");
  await page.getByRole("button", { name: "Compare seats" }).click();
  await expect(
    page.getByTestId("comparison-canvas").getByText("Screen distance"),
  ).toBeVisible();
  await expect(page.getByText("1 selected", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Back to seats" }).click();
  await expect(previewButton).toBeVisible();
  await canvas.evaluate((element) => {
    const gl = (element as HTMLCanvasElement).getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  });
  await expect(page.getByText(/3D graphics are unavailable/)).toBeVisible();
  await page.getByRole("button", { name: "Use 2D seat map" }).click();
  await expect(page.getByText("1 selected", { exact: true })).toBeVisible();
  await expect(page.locator('button[aria-pressed="true"]')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test("offers the 2D map when the browser cannot create a WebGL context", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      type: string,
      ...args: unknown[]
    ) {
      if (type.startsWith("webgl")) return null;
      return Reflect.apply(original, this, [type, ...args]);
    } as typeof original;
  });
  await page.goto("/dev/auditorium");
  await expect(page.getByText(/3D graphics are unavailable/)).toBeVisible();
  await page.getByRole("button", { name: "Use 2D seat map" }).click();
  await expect(page.getByRole("button", { name: /A2/ })).toBeVisible();
});

test("switches all cinema format presets and shares selection with the 2D map", async ({
  page,
}) => {
  await page.goto("/dev/auditorium/presets");
  const picker = page.getByLabel("Auditorium preset");
  const formats = await picker
    .locator("option")
    .evaluateAll((options) =>
      options.map((option) => (option as HTMLOptionElement).value),
    );
  expect(formats).toHaveLength(10);
  for (const format of formats) {
    await picker.selectOption(format);
    await expect(page.getByTestId("engine-metrics")).toHaveText(
      /^[1-9]\d* draw calls · [1-9]\d* triangles$/,
    );
  }
  await page.getByRole("button", { name: "Show 2D" }).click();
  await page
    .getByRole("button", { name: /Seat A.*available/i })
    .first()
    .click();
  await expect(page.getByText("1 selected", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Show 3D" }).click();
  await expect(
    page.getByRole("button", { name: "View from this seat" }),
  ).toBeEnabled();
});

test("inspects front, middle, rear, corner and elevated seats without selecting them", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/dev/auditorium/presets");
  await page.getByLabel("Auditorium preset").selectOption("panoramic");
  await page.getByRole("button", { name: "View from this seat" }).click();
  const picker = page.getByLabel("Preview seat");
  const viewport = page.getByTestId("auditorium-canvas");
  const distances = new Set<string>();
  for (const [row, number] of [
    ["A", 9],
    ["F", 9],
    ["K", 9],
    ["A", 1],
    ["I", 9],
  ] as const) {
    await picker.selectOption(
      `panoramic-row-${row.charCodeAt(0) - 65}-seat-${number}`,
    );
    await expect(viewport.getByRole("status")).toHaveText(
      `View from ${row}${number} · Simulation`,
    );
    await expect(viewport.locator("canvas")).toHaveAttribute(
      "data-motion",
      "ready",
    );
    distances.add(
      await viewport
        .getByText("Screen distance", { exact: true })
        .locator("..")
        .locator("dd")
        .innerText(),
    );
  }
  expect(distances.size).toBe(5);
  const canvas = viewport.locator("canvas");
  const before = await canvas.screenshot();
  const frame = (await canvas.boundingBox())!;
  await page.mouse.move(frame.x + frame.width / 2, frame.y + frame.height / 2);
  await page.mouse.down();
  await page.mouse.move(
    frame.x + frame.width / 2 + 90,
    frame.y + frame.height / 2 - 40,
    { steps: 6 },
  );
  await page.mouse.up();
  const after = await canvas.screenshot();
  expect(after.equals(before)).toBe(false);
  await expect(page.getByText("0 selected", { exact: true })).toBeVisible();
});
