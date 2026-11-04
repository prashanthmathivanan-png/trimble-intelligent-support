import { describe, it, expect } from "vitest";
import { formatPdfDateTime } from "./formatPdfDateTime";

describe("formatPdfDateTime", () => {
  it("returns empty string for empty values", () => {
    expect(formatPdfDateTime("")).toBe("");
    expect(formatPdfDateTime(null)).toBe("");
  });

  it("formats ISO timestamps in UTC", () => {
    expect(formatPdfDateTime("2026-10-07T13:12:11Z")).toBe("2026-10-07 13:12 UTC");
  });

  it("formats Date instances using UTC components", () => {
    const date = new Date(Date.UTC(2026, 9, 7, 13, 12, 11));
    expect(formatPdfDateTime(date)).toBe("2026-10-07 13:12 UTC");
  });

  it("returns original string when the date is invalid", () => {
    expect(formatPdfDateTime("not-a-date")).toBe("not-a-date");
  });
});
