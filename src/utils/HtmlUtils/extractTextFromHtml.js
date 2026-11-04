import DOMPurify from "dompurify";

/**
 * Extracts plain text from HTML content safely via DOMPurify.
 * Strips all tags and returns only text content (no innerHTML assignment).
 *
 * @param {string} html - HTML content to extract text from
 * @returns {string} - Plain text without HTML tags
 */
export const extractTextFromHtml = (html) => {
  if (!html || typeof html !== "string") return "";

  try {
    const sanitizedTextOnly = DOMPurify.sanitize(html, {
      ALLOWED_TAGS: [],
      ALLOWED_ATTR: [],
      KEEP_CONTENT: true,
    });
    const parser = new DOMParser();
    const doc = parser.parseFromString(sanitizedTextOnly, "text/html");
    const text = doc.body?.textContent || "";
    return text.replace(/\s+/g, " ").trim();
  } catch {
    return "";
  }
};
