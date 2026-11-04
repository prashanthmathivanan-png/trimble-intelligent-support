import { describe, it, expect } from "vitest";
import { formatPdfCurrency } from "./formatPdfCurrency";

describe("formatPdfCurrency", () => {
  it("returns empty string for empty values", () => {
    expect(formatPdfCurrency("")).toBe("");
    expect(formatPdfCurrency(null)).toBe("");
  });

  it("formats with the provided ISO currency code (not a hardcoded dollar)", () => {
    expect(formatPdfCurrency(10, "EUR")).toMatch(/10\.00/);
    expect(formatPdfCurrency(10, "EUR")).toContain("€");
    expect(formatPdfCurrency(10, "INR")).toMatch(/10\.00/);
  });

  it("formats USD via Intl when currency is USD", () => {
    expect(formatPdfCurrency(10, "USD")).toBe("$10.00");
  });

  it("falls back to plain decimals when currency is missing", () => {
    expect(formatPdfCurrency(10.5, "")).toBe("10.50");
  });

  it("leaves already-formatted strings unchanged", () => {
    expect(formatPdfCurrency("€12.00", "EUR")).toBe("€12.00");
    expect(formatPdfCurrency("$30.00", "USD")).toBe("$30.00");
  });
});
