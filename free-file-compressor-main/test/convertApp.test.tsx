import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ConvertApp } from "../src/components/ConvertApp";
import { LanguageProvider } from "../src/i18n/LanguageContext";

function renderConvert() {
  return render(
    <LanguageProvider>
      <ConvertApp />
    </LanguageProvider>
  );
}

describe("ConvertApp", () => {
  it("starts on images → PDF with A4 and a visible notes panel", () => {
    renderConvert();

    expect(screen.getByText("Add your files.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Images → PDF" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByLabelText("Page size")).toHaveProperty("value", "a4");
    expect(screen.getByText("Good to know")).toBeTruthy();
    expect(screen.getByText("JPG, PNG, WebP, GIF and BMP images are accepted.")).toBeTruthy();
  });

  it("switches to PDF → images with ZIP on by default", () => {
    renderConvert();

    fireEvent.click(screen.getByRole("button", { name: "PDF → Images" }));

    expect(screen.getByRole("button", { name: "PDF → Images" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByLabelText("Image format")).toHaveProperty("value", "png");
    expect(screen.getByRole("checkbox", { name: /Pack into one ZIP/ })).toHaveProperty("checked", true);
    expect(
      screen.getByText("Pages keep their real numbers: a range starting at 5 still gives page-05.")
    ).toBeTruthy();
    expect(
      screen.getByText("Password-protected PDFs are not supported — remove the password first.")
    ).toBeTruthy();
  });
});
