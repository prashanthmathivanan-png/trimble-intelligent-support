import DOMPurify from "dompurify";

/**
 * Sanitizes HTML content to prevent XSS attacks using DOMPurify
 * This is the industry-standard approach for HTML sanitization
 *
 * @param {string} html - Raw HTML content from email body
 * @returns {string} - Sanitized HTML safe for rendering
 *
 * Security features (handled by DOMPurify):
 * - Removes all script tags and their content
 * - Removes all event handler attributes (onclick, onload, etc.)
 * - Removes javascript:, data:, and vbscript: protocol URLs
 * - Removes all unsafe tags (iframe, object, embed, form, input, etc.)
 * - Prevents DOM clobbering attacks
 * - Prevents mutation XSS (mXSS) attacks
 *
 * Configuration:
 * - SAFE_FOR_TEMPLATES: Prevents DOM clobbering
 * - ALLOWED_TAGS: Whitelist of safe HTML tags
 * - ALLOWED_ATTR: Whitelist of safe attributes
 * - ALLOW_DATA_ATTR: Disabled for security
 *
 * @example
 * const safe = sanitizeHtml('<p>Hello</p><script>alert("xss")</script>');
 * // Returns: '<p>Hello</p>'
 */
export const sanitizeHtml = (html) => {
  if (!html || typeof html !== "string") return "";

  try {
    const config = {
      ALLOWED_TAGS: [
        "p",
        "br",
        "strong",
        "em",
        "u",
        "s",
        "b",
        "i",
        "h1",
        "h2",
        "h3",
        "h4",
        "h5",
        "h6",
        "ul",
        "ol",
        "li",
        "a",
        "span",
        "div",
        "blockquote",
        "pre",
        "code",
        "table",
        "thead",
        "tbody",
        "tr",
        "th",
        "td",
        "hr",
        "img",
      ],
      ALLOWED_ATTR: [
        "href",
        "title",
        "alt",
        "src",
        "class",
        "id",
        "width",
        "height",
        "colspan",
        "rowspan",
      ],
      ALLOWED_URI_REGEXP: /^(?:(?:https?|mailto|tel):)/i,
      ALLOW_DATA_ATTR: false,
      SAFE_FOR_TEMPLATES: true,
      RETURN_DOM: false,
      RETURN_DOM_FRAGMENT: false,
      RETURN_DOM_IMPORT: false,
      FORCE_BODY: true,
      SANITIZE_DOM: true,
      KEEP_CONTENT: true,
    };

    const sanitized = DOMPurify.sanitize(html, config);
    return sanitized;
  } catch (error) {
    console.error("Error sanitizing HTML with DOMPurify:", error);
    return "";
  }
};

/**
 * Extracts plain text from HTML content safely
 * Strips all HTML tags and returns only the text content
 *
 * @param {string} html - HTML content to extract text from
 * @returns {string} - Plain text without HTML tags
 *
 * @example
 * const text = extractTextFromHtml('<p>Hello <strong>World</strong></p>');
 * // Returns: 'Hello World'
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
  } catch (error) {
    console.error("Error extracting text from HTML:", error);
    return "";
  }
};

/**
 * Gets the first line of text for preview display
 * Handles both plain text and HTML content
 *
 * @param {string} text - Text content (HTML or plain text)
 * @param {boolean} isHtml - Whether the content is HTML
 * @returns {string} - First line preview (max 100 characters)
 *
 * @example
 * const preview = getFirstLinePreview('<p>First line</p><p>Second line</p>', true);
 * // Returns: 'First lineSecond line' (HTML tags removed but no paragraph separation)
 *
 * const preview2 = getFirstLinePreview('Line 1\nLine 2', false);
 * // Returns: 'Line 1'
 */
export const getFirstLinePreview = (text, isHtml) => {
  if (!text || typeof text !== "string") return "";

  try {
    const plainText = isHtml ? extractTextFromHtml(text) : text;
    const lines = plainText.split(/\r?\n/).filter((line) => line.trim());
    const firstLine = lines[0] || "";

    const trimmed = firstLine.trim();
    return trimmed.length > 100 ? trimmed.substring(0, 100) + "..." : trimmed;
  } catch (error) {
    console.error("Error getting first line preview:", error);
    return "";
  }
};

/**
 * Validates email content before rendering
 * Checks for common security issues and malformed content
 *
 * @param {string} content - Email content to validate
 * @param {string} bodyType - Type of content ('html' or 'text')
 * @returns {Object} - Validation result with isValid flag and sanitized content
 *
 * @example
 * const result = validateEmailContent('<p>Safe content</p>', 'html');
 * // Returns: { isValid: true, content: '<p>Safe content</p>', warnings: [], removedTags: [] }
 */
export const validateEmailContent = (content, bodyType = "text") => {
  const result = {
    isValid: true,
    content: "",
    warnings: [],
    removedTags: [],
  };

  if (!content || typeof content !== "string") {
    result.isValid = false;
    result.warnings.push("Empty or invalid content");
    return result;
  }

  if (bodyType === "html") {
    const dangerousPatterns = [
      { pattern: /<script/i, name: "script tag" },
      { pattern: /javascript:/i, name: "javascript: protocol" },
      { pattern: /on\w+\s*=/i, name: "event handler" },
      { pattern: /<iframe/i, name: "iframe tag" },
      { pattern: /<object/i, name: "object tag" },
      { pattern: /<embed/i, name: "embed tag" },
      { pattern: /<form/i, name: "form tag" },
      { pattern: /data:text\/html/i, name: "data URL" },
    ];

    dangerousPatterns.forEach(({ pattern, name }) => {
      if (pattern.test(content)) {
        result.warnings.push(
          `Potentially dangerous ${name} detected (will be removed)`,
        );
        result.removedTags.push(name);
      }
    });

    const originalLength = content.length;
    result.content = sanitizeHtml(content);
    const sanitizedLength = result.content.length;

    if (originalLength > sanitizedLength + 100) {
      result.warnings.push(
        `Significant content removed during sanitization (${originalLength - sanitizedLength} characters)`,
      );
    }
  } else {
    result.content = content;
  }

  return result;
};

/**
 * Checks if DOMPurify is properly initialized
 * Useful for debugging and ensuring security library is loaded
 *
 * @returns {boolean} - True if DOMPurify is available
 */
export const isDOMPurifyAvailable = () => {
  return (
    typeof DOMPurify !== "undefined" && typeof DOMPurify.sanitize === "function"
  );
};
