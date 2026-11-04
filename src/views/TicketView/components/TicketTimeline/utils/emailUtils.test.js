import { describe, it, expect } from "vitest";
import { formatDate, formatFullDate, formatFileSize } from "./emailUtils";

describe("emailUtils", () => {
  describe("formatDate", () => {
    it("returns date in DD Month YYYY HH:MM format", () => {
      const date = "2025-12-10T09:00:00Z";
      expect(formatDate(date)).toContain("10");
      expect(formatDate(date)).toContain("2025");
    });

    it("returns empty string for missing date", () => {
      expect(formatDate("")).toBe("");
      expect(formatDate(null)).toBe("");
    });
  });

  describe("formatFullDate", () => {
    it("returns formatted full date and time", () => {
      const date = "2025-12-05T13:22:00Z";
      const result = formatFullDate(date);
      expect(result).toContain("12/05/2025");
      expect(result).toContain("PM");
    });

    it("returns empty string for invalid date", () => {
      expect(formatFullDate("")).toBe("");
      expect(formatFullDate(null)).toBe("");
    });
  });

  describe("formatFileSize", () => {
    it("formats bytes correctly", () => {
      expect(formatFileSize(500)).toBe("500 B");
    });

    it("formats kilobytes correctly", () => {
      expect(formatFileSize(1024)).toBe("1.0 KB");
      expect(formatFileSize(2048)).toBe("2.0 KB");
    });

    it("formats megabytes correctly", () => {
      expect(formatFileSize(1048576)).toBe("1.0 MB");
      expect(formatFileSize(5242880)).toBe("5.0 MB");
    });

    it("rounds to one decimal place", () => {
      expect(formatFileSize(1536)).toBe("1.5 KB");
      expect(formatFileSize(1572864)).toBe("1.5 MB");
    });
  });
});
