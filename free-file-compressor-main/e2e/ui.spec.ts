import { expect, test } from "@playwright/test";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { makeNoisePng } from "./helpers/makeNoisePng";

test.describe("UI system", () => {
  test("loads without runtime errors and applies the glass + backdrop layers", async ({ page }) => {
    const problems: string[] = [];
    page.on("pageerror", (error) => problems.push(`pageerror: ${error.message}`));
    page.on("console", (message) => {
      if (message.type() !== "error") return;
      const text = message.text();
      if (/vite|websocket|favicon/i.test(text)) return;
      problems.push(`console: ${text}`);
    });

    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Batch Image Compressor" }).first()).toBeVisible();
    await page.waitForTimeout(1200);

    // Glassmorphism actually resolved to a backdrop blur.
    const filters = await page.evaluate(() =>
      [...document.querySelectorAll(".glass, .glass-card")].map((el) => {
        const style = getComputedStyle(el);
        return style.backdropFilter || style.getPropertyValue("-webkit-backdrop-filter");
      })
    );
    expect(filters.length).toBeGreaterThan(0);
    expect(filters.every((value) => value.includes("blur"))).toBe(true);

    // Floating backdrop exists, is decorative, and sits behind the content.
    const backdrop = page.locator("[aria-hidden='true']").first();
    await expect(backdrop).toBeAttached();

    // Guidance arrows are present and localized.
    await expect(page.getByTestId("arrow-start")).toContainText("Start here");
    await expect(page.getByTestId("arrow-step-2")).toContainText("Next step");
    await expect(page.getByTestId("arrow-step-3")).toContainText("Next step");

    // With an image queued, step 2 points at the compress button.
    const dir = mkdtempSync(join(tmpdir(), "ui-fixture-"));
    const photo = join(dir, "ui.png");
    writeFileSync(photo, makeNoisePng(120, 120, 3));
    await page.locator('input[type="file"]').setInputFiles(photo);
    await expect(page.getByTestId("file-card")).toHaveCount(1);
    await expect(page.getByTestId("step-2")).toContainText("Press this");

    expect(problems).toEqual([]);
  })


});
