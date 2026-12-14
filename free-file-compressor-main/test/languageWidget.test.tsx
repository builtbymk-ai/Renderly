import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { translations } from "../src/i18n/translations";
import { renderApp } from "./renderApp";
import {
  installFakeCanvas,
  installFakeImage,
  installFakeObjectUrls,
  installMatchMedia,
  installObserverStubs,
} from "./assets";

const APPEAR_MS = 1000;
const AUTO_FOLD_MS = 3000;

describe("LanguageWidget", () => {
  let restores: Array<() => void>;

  beforeEach(() => {
    restores = [
      installMatchMedia(),
      installObserverStubs(),
      installFakeImage(),
      installFakeCanvas(),
      installFakeObjectUrls({ created: [], revoked: [] }),
    ];
  });

  afterEach(() => {
    cleanup();
    for (const restore of restores.reverse()) restore();
  });

  const panel = () => document.querySelector("#language-panel");
  const isOpen = () => panel()?.getAttribute("data-open") === "true";

  it("starts folded, slides out ~1s after load, then auto-folds after ~3s idle", async () => {
    const start = Date.now();
    renderApp({ withWidget: true });

    expect(isOpen()).toBe(false);
    expect(screen.getByTestId("language-icon")).toBeTruthy();

    await waitFor(() => expect(isOpen()).toBe(true), { timeout: 3000 });
    const appearedAt = Date.now() - start;
    expect(appearedAt).toBeGreaterThanOrEqual(APPEAR_MS - 100);
    expect(appearedAt).toBeLessThan(APPEAR_MS + 900);

    await waitFor(() => expect(isOpen()).toBe(false), {
      timeout: APPEAR_MS + AUTO_FOLD_MS + 3000,
    });
    const foldedAt = Date.now() - start;
    expect(foldedAt).toBeGreaterThanOrEqual(APPEAR_MS + AUTO_FOLD_MS - 150);
  });

  it("re-opens from the floating icon and closes instantly on X", async () => {
    renderApp({ withWidget: true });

    await waitFor(() => expect(isOpen()).toBe(true), { timeout: 3000 });

    fireEvent.click(screen.getByTestId("language-close"));
    await waitFor(() => expect(isOpen()).toBe(false), { timeout: 2000 });

    fireEvent.click(screen.getByTestId("language-icon"));
    await waitFor(() => expect(isOpen()).toBe(true), { timeout: 2000 });

    // Manual close is immediate — well before the 3s auto-fold.
    const closedAt = Date.now();
    fireEvent.click(screen.getByTestId("language-close"));
    await waitFor(() => expect(isOpen()).toBe(false), { timeout: 1500 });
    expect(Date.now() - closedAt).toBeLessThan(AUTO_FOLD_MS);
  });

  it("stays open while the user is interacting with it", async () => {
    renderApp({ withWidget: true });
    await waitFor(() => expect(isOpen()).toBe(true), { timeout: 3000 });

    // Interact part-way through the 3s window, which restarts it.
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 1600));
    });
    fireEvent.mouseEnter(panel()!);
    fireEvent.mouseMove(panel()!);

    // Past the original fold deadline, but inside the restarted window.
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 1800));
    });

    expect(isOpen()).toBe(true);
  });

  it("switches the copy for every step and updates the html lang", async () => {
    renderApp({ withWidget: true });
    await waitFor(() => expect(isOpen()).toBe(true), { timeout: 3000 });

    fireEvent.click(screen.getByTestId("language-option-ha"));
    await waitFor(() => expect(document.documentElement.lang).toBe("ha"));
    expect(screen.getByText(translations.ha.step1Title)).toBeTruthy();
    expect(screen.getByText(translations.ha.step1Title)).toBeTruthy();
    expect(screen.getByText(translations.ha.minSizeTitle)).toBeTruthy();
    expect(screen.getByText(translations.ha.compressButton)).toBeTruthy();
    expect(screen.getByText(translations.ha.downloadButton)).toBeTruthy();
    // Light mode → the toggle reads "Hake"; flipping it reads "Duhu".
    expect(screen.getByText(translations.ha.toggleLight)).toBeTruthy();
    fireEvent.click(screen.getByTestId("color-mode-toggle"));
    expect(screen.getByText(translations.ha.toggleDark)).toBeTruthy();

    fireEvent.click(screen.getByTestId("language-icon"));
    await waitFor(() => expect(isOpen()).toBe(true), { timeout: 2000 });
    fireEvent.click(screen.getByTestId("language-option-pcm"));

    await waitFor(() => expect(document.documentElement.lang).toBe("pcm"));
    expect(screen.getByText(translations.pcm.step1Title)).toBeTruthy();
    expect(screen.getByText("COMPRESS AM")).toBeTruthy();
    expect(screen.getByText("DOWNLOAD AM")).toBeTruthy();

    fireEvent.click(screen.getByTestId("language-icon"));
    await waitFor(() => expect(isOpen()).toBe(true), { timeout: 2000 });
    fireEvent.click(screen.getByTestId("language-option-en"));

    await waitFor(() => expect(document.documentElement.lang).toBe("en"));
    expect(screen.getByText("COMPRESS IMAGES")).toBeTruthy();
  });
});
