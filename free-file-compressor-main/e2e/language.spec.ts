import { expect, test, type Download } from "@playwright/test";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { makeNoisePng } from "./helpers/makeNoisePng";

const PANEL = '[data-testid="language-panel"]';

test.describe("Language widget (real browser)", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("defaults to English, slides out, auto-folds, reopens, and switches copy", async ({ page }) => {
    const panel = page.locator(PANEL);
    const icon = page.getByTestId("language-icon");

    // English (US) is active on load and the widget starts folded.
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Batch Image Compressor");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(panel).toBeHidden();

    // Slides out about 1s after load.
    await expect(panel).toBeVisible({ timeout: 5000 });

    // Nobody interacts → folds back, leaving only the icon.
    await expect(panel).toBeHidden({ timeout: 10_000 });
    await expect(icon).toBeVisible();

    // Icon re-opens it.
    await icon.click();
    await expect(panel).toBeVisible();

    // Hausa updates every step and the toggle label (Duhu).
    await page.getByTestId("language-option-ha").click();
    await expect(page.locator("html")).toHaveAttribute("lang", "ha");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Abun Rage Girman Hoto");
    await expect(page.getByTestId("step-1").getByRole("heading")).toHaveText(
      "Taba nan ka zaɓi hotunanka — guda 6 ne kawai zai ɗauka a lokaci ɗaya."
    );
    await expect(page.getByTestId("step-2").getByRole("heading")).toHaveText("To, yanzu mu rage su.");
    await expect(page.getByTestId("step-3").getByRole("heading")).toHaveText(
      "Sauke hotunanka da aka rage."
    );
    await expect(page.getByRole("button", { name: /RAGE SU/ })).toBeVisible();
    await expect(page.getByRole("button", { name: /SAUKE SU/ })).toBeVisible();
    // Localized theme switch: "Hake" (light) → "Duhu" (dark).
    await expect(page.getByTestId("color-mode-toggle")).toContainText("Hake");
    await page.getByTestId("color-mode-toggle").click();
    await expect(page.getByTestId("color-mode-toggle")).toContainText("Duhu");
  });

  test("X folds it immediately and Pidgin copy applies", async ({ page }) => {
    const panel = page.locator(PANEL);
    await expect(panel).toBeVisible({ timeout: 5000 });

    // Hovering keeps it open, then the X folds it at once.
    await panel.hover();
    await page.getByTestId("language-close").click();
    await expect(panel).toBeHidden({ timeout: 2000 });
    await expect(page.getByTestId("language-icon")).toBeVisible();

    await page.getByTestId("language-icon").click();
    await expect(panel).toBeVisible();
    await page.getByTestId("language-option-pcm").click();

    await expect(page.locator("html")).toHaveAttribute("lang", "pcm");
    await expect(page.getByTestId("step-1").getByRole("heading")).toHaveText(
      "Drop your files here, max 6 o!"
    );
    await expect(page.getByRole("button", { name: /COMPRESS AM/ })).toBeVisible();
    await expect(page.getByRole("button", { name: /DOWNLOAD AM/ })).toBeVisible();

    // A reload always comes back to English.
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Batch Image Compressor");
  });

  test("runs the whole compress + download flow with Pidgin copy", async ({ page }) => {
    const panel = page.locator(PANEL);
    await expect(panel).toBeVisible({ timeout: 5000 });
    await page.getByTestId("language-option-pcm").click();
    await expect(page.locator("html")).toHaveAttribute("lang", "pcm");

    const dir = mkdtempSync(join(tmpdir(), "pcm-fixture-"));
    const photo = join(dir, "pidgin.png");
    writeFileSync(photo, makeNoisePng(600, 600, 11));
    await page.locator('input[type="file"]').setInputFiles(photo);
    await expect(page.getByTestId("file-card")).toHaveCount(1);

    // Localised statuses through the compress step.
    await expect(page.getByText("E dey wait")).toBeVisible();
    await page.getByRole("button", { name: /COMPRESS AM/ }).click();
    await expect(page.locator('[data-status="done"]')).toHaveCount(1, { timeout: 60_000 });
    // Both the badge and the card overlay read "E don finish".
    await expect(page.getByText("E don finish").first()).toBeVisible();
    await expect(
      page.getByText("All the photos don finish. You can check am and download.")
    ).toBeVisible();

    // Localised download step, which still clears all state afterwards.
    const downloads: Download[] = [];
    page.on("download", (download) => downloads.push(download));
    await page.getByRole("button", { name: /DOWNLOAD AM/ }).click();
    await expect.poll(() => downloads.length, { timeout: 30_000 }).toBe(1);
    await expect(
      page.getByText("Download don start. We don clear everything from memory.")
    ).toBeVisible();
    await expect(page.getByTestId("file-card")).toHaveCount(0);
    await expect(page.getByText("No photo here yet. Add up to 6 make we start.")).toBeVisible();
  })

  test("Hausa reads Haske on light and Duhu on dark", async ({ page }) => {
    await expect(page.locator(PANEL)).toBeVisible({ timeout: 5000 });
    await page.getByTestId("language-option-ha").click();

    const toggle = page.getByTestId("color-mode-toggle");
    await expect(toggle).toContainText("Haske");
    expect(await toggle.getAttribute("aria-label")).toBe("Koma haske");

    await toggle.click();
    await expect(toggle).toContainText("Duhu");
    expect(await toggle.getAttribute("aria-label")).toBe("Koma duhu");
  });
});
