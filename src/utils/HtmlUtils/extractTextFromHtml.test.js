import { describe, it, expect } from "vitest";
import { extractTextFromHtml } from "./extractTextFromHtml";

describe("extractTextFromHtml", () => {
  it("extracts plain text from HTML", () => {
    expect(extractTextFromHtml("<p>Hello <strong>World</strong></p>")).toBe("Hello World");
  });

  it("handles nested tags", () => {
    expect(extractTextFromHtml("<div><p>Nested <span>content</span></p></div>")).toBe(
      "Nested content"
    );
  });

  it("handles null, undefined, and empty input", () => {
    expect(extractTextFromHtml(null)).toBe("");
    expect(extractTextFromHtml(undefined)).toBe("");
    expect(extractTextFromHtml("")).toBe("");
  });

  it("handles non-string input", () => {
    expect(extractTextFromHtml(123)).toBe("");
    expect(extractTextFromHtml({})).toBe("");
  });

  it("handles plain text without HTML", () => {
    expect(extractTextFromHtml("Plain text")).toBe("Plain text");
  });

  it("normalizes whitespace across block tags", () => {
    expect(extractTextFromHtml("<p>Line 1</p>\n<p>Line 2</p>")).toBe("Line 1 Line 2");
  });

  it("strips tags from preview-style content", () => {
    const html = "<p>Thank you for contacting Trimble Support. We've received your inquiry.</p>";
    const result = extractTextFromHtml(html);
    expect(result).not.toContain("<p>");
    expect(result).toBe("Thank you for contacting Trimble Support. We've received your inquiry.");
  });
});
