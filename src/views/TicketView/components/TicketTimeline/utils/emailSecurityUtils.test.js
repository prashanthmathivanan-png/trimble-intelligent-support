import { describe, test, expect } from "vitest";
/**
 * Tests for Email Security Utilities
 */

import {
  sanitizeHtml,
  extractTextFromHtml,
  getFirstLinePreview,
  validateEmailContent,
} from "./emailSecurityUtils";

describe("sanitizeHtml (using DOMPurify)", () => {
  test("removes script tags", () => {
    const malicious = '<p>Hello</p><script>alert("XSS")</script>';
    const result = sanitizeHtml(malicious);
    expect(result).not.toContain("<script");
    expect(result).toContain("Hello");
  });

  test("removes iframe tags", () => {
    const malicious = '<p>Content</p><iframe src="evil.com"></iframe>';
    const result = sanitizeHtml(malicious);
    expect(result).not.toContain("<iframe");
  });

  test("removes event handlers", () => {
    const malicious = "<div onclick=\"alert('XSS')\">Click me</div>";
    const result = sanitizeHtml(malicious);
    expect(result).not.toContain("onclick");
  });

  test("removes javascript: protocol", () => {
    const malicious = "<a href=\"javascript:alert('XSS')\">Link</a>";
    const result = sanitizeHtml(malicious);
    expect(result).not.toContain("javascript:");
  });

  test("removes data:text/html URLs", () => {
    const malicious = '<img src="data:text/html,<script>alert(1)</script>">';
    const result = sanitizeHtml(malicious);
    expect(result).not.toContain("data:text/html");
  });

  test("handles null and undefined input", () => {
    expect(sanitizeHtml(null)).toBe("");
    expect(sanitizeHtml(undefined)).toBe("");
    expect(sanitizeHtml("")).toBe("");
  });

  test("handles non-string input", () => {
    expect(sanitizeHtml(123)).toBe("");
    expect(sanitizeHtml({})).toBe("");
    expect(sanitizeHtml([])).toBe("");
  });

  test("preserves safe HTML", () => {
    const safe = "<p>Hello <strong>World</strong></p>";
    const result = sanitizeHtml(safe);
    expect(result).toContain("Hello");
    expect(result).toContain("World");
  });

  test("removes multiple types of dangerous content", () => {
    const malicious = `
      <p>Safe content</p>
      <script>alert('xss')</script>
      <iframe src="evil.com"></iframe>
      <div onclick="evil()">Click</div>
      <a href="javascript:void(0)">Link</a>
    `;
    const result = sanitizeHtml(malicious);
    expect(result).not.toContain("<script");
    expect(result).not.toContain("<iframe");
    expect(result).not.toContain("onclick");
    expect(result).not.toContain("javascript:");
    expect(result).toContain("Safe content");
  });

  test("allows safe links with https", () => {
    const safe = '<a href="https://example.com">Link</a>';
    const result = sanitizeHtml(safe);
    expect(result).toContain("https://example.com");
  });

  test("removes unsafe protocols from links", () => {
    const malicious = '<a href="javascript:alert(1)">Link</a>';
    const result = sanitizeHtml(malicious);
    expect(result).not.toContain("javascript:");
  });
});

describe("extractTextFromHtml", () => {
  test("extracts plain text from HTML", () => {
    const html = "<p>Hello <strong>World</strong></p>";
    const result = extractTextFromHtml(html);
    expect(result).toBe("Hello World");
  });

  test("handles nested tags", () => {
    const html = "<div><p>Nested <span>content</span></p></div>";
    const result = extractTextFromHtml(html);
    expect(result).toBe("Nested content");
  });

  test("handles null and undefined input", () => {
    expect(extractTextFromHtml(null)).toBe("");
    expect(extractTextFromHtml(undefined)).toBe("");
    expect(extractTextFromHtml("")).toBe("");
  });

  test("handles non-string input", () => {
    expect(extractTextFromHtml(123)).toBe("");
    expect(extractTextFromHtml({})).toBe("");
  });

  test("handles plain text without HTML", () => {
    const text = "Plain text";
    const result = extractTextFromHtml(text);
    expect(result).toBe("Plain text");
  });

  test("removes line breaks and extra whitespace", () => {
    const html = "<p>Line 1</p>\n<p>Line 2</p>";
    const result = extractTextFromHtml(html);
    expect(result).toContain("Line 1");
    expect(result).toContain("Line 2");
    // Whitespace should be normalized
    expect(result).toBe("Line 1 Line 2");
  });

  test("strips HTML tags from preview text", () => {
    const html =
      "<p>Thank you for contacting Trimble Support. We've received your inquiry.</p>";
    const result = extractTextFromHtml(html);
    expect(result).not.toContain("<p>");
    expect(result).not.toContain("</p>");
    expect(result).toBe(
      "Thank you for contacting Trimble Support. We've received your inquiry.",
    );
  });
});

describe("getFirstLinePreview", () => {
  test("returns first line of plain text", () => {
    const text = "First line\nSecond line\nThird line";
    const result = getFirstLinePreview(text, false);
    expect(result).toBe("First line");
  });

  test("returns first line of HTML content", () => {
    const html = "<p>First line</p><p>Second line</p>";
    const result = getFirstLinePreview(html, true);
    expect(result).toBe("First lineSecond line");
  });

  test("strips HTML tags from preview (no visible tags)", () => {
    const html =
      "<p>Thank you for contacting Trimble Support. We've received your inquiry about the Trimble X9 unit and will respond shortly.</p>";
    const result = getFirstLinePreview(html, true);
    expect(result).not.toContain("<p>");
    expect(result).not.toContain("</p>");
    expect(result).toContain("Thank you for contacting Trimble Support");
  });

  test("truncates long lines to 100 characters", () => {
    const longText = "a".repeat(150);
    const result = getFirstLinePreview(longText, false);
    expect(result.length).toBe(103); // 100 + "..."
    expect(result.endsWith("...")).toBe(true);
  });

  test("handles null and undefined input", () => {
    expect(getFirstLinePreview(null, false)).toBe("");
    expect(getFirstLinePreview(undefined, false)).toBe("");
    expect(getFirstLinePreview("", false)).toBe("");
  });

  test("handles non-string input", () => {
    expect(getFirstLinePreview(123, false)).toBe("");
    expect(getFirstLinePreview({}, false)).toBe("");
  });

  test("filters out empty lines", () => {
    const text = "\n\n\nFirst line with content\nSecond line";
    const result = getFirstLinePreview(text, false);
    expect(result).toBe("First line with content");
  });

  test("trims whitespace from first line", () => {
    const text = "   First line with spaces   \nSecond line";
    const result = getFirstLinePreview(text, false);
    expect(result).toBe("First line with spaces");
  });
});

describe("validateEmailContent", () => {
  test("validates safe HTML content", () => {
    const safe = "<p>Safe content</p>";
    const result = validateEmailContent(safe, "html");
    expect(result.isValid).toBe(true);
    expect(result.content).toBe(safe);
    expect(result.warnings.length).toBe(0);
  });

  test("detects dangerous script tags", () => {
    const malicious = '<p>Content</p><script>alert("XSS")</script>';
    const result = validateEmailContent(malicious, "html");
    expect(result.warnings.length).toBeGreaterThan(0);
    expect(result.content).not.toContain("<script");
  });

  test("detects dangerous event handlers", () => {
    const malicious = '<div onclick="evil()">Click</div>';
    const result = validateEmailContent(malicious, "html");
    expect(result.warnings.length).toBeGreaterThan(0);
    expect(result.content).not.toContain("onclick");
  });

  test("handles plain text content", () => {
    const text = "Plain text content";
    const result = validateEmailContent(text, "text");
    expect(result.isValid).toBe(true);
    expect(result.content).toBe(text);
    expect(result.warnings.length).toBe(0);
  });

  test("handles empty content", () => {
    const result = validateEmailContent("", "html");
    expect(result.isValid).toBe(false);
    expect(result.warnings.length).toBeGreaterThan(0);
  });

  test("handles null and undefined content", () => {
    const result1 = validateEmailContent(null, "html");
    expect(result1.isValid).toBe(false);

    const result2 = validateEmailContent(undefined, "html");
    expect(result2.isValid).toBe(false);
  });

  test("detects multiple dangerous patterns", () => {
    const malicious = `
      <script>alert('xss')</script>
      <iframe src="evil.com"></iframe>
      <div onclick="bad()">Click</div>
    `;
    const result = validateEmailContent(malicious, "html");
    expect(result.warnings.length).toBeGreaterThan(2);
  });
});
