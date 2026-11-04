import { describe, it, expect } from "vitest";
import { getInitials } from "./stringUtils";

describe("getInitials", () => {
  it("should return two initials for a full name", () => {
    expect(getInitials("John Doe")).toBe("JD");
  });

  it("should return first and last initials for three-word names", () => {
    expect(getInitials("John Michael Doe")).toBe("JD");
  });

  it("should return first two characters for a single name", () => {
    expect(getInitials("John")).toBe("JO");
  });

  it("should return ?? for null or undefined", () => {
    expect(getInitials(null)).toBe("??");
    expect(getInitials(undefined)).toBe("??");
  });

  it("should return ?? for empty or whitespace-only strings", () => {
    expect(getInitials("")).toBe("??");
    expect(getInitials("   ")).toBe("??");
  });

  it("should handle extra whitespace in names", () => {
    expect(getInitials("  John   Doe  ")).toBe("JD");
  });

  it("should return uppercase initials", () => {
    expect(getInitials("jane doe")).toBe("JD");
  });

  it("should return only first initial when firstNameOnly is true", () => {
    expect(getInitials("John Doe", true)).toBe("J");
    expect(getInitials("jane", true)).toBe("J");
  });
});
