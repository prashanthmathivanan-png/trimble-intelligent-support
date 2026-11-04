/**
 * Formats a monetary value for PDF reports using the case currency code.
 * Never hardcodes a dollar symbol — uses Intl with the provided ISO code
 * (e.g. USD, EUR, INR). Falls back to a plain decimal when no code is available.
 *
 * Already-formatted strings (non-numeric) are returned unchanged so resolution
 * totals from mappers are not double-formatted.
 *
 * @param {number|string|null|undefined} value
 * @param {string} [currencyCode]
 * @returns {string}
 */
export const formatPdfCurrency = (value, currencyCode = "") => {
  if (value == null || value === "") return "";

  const raw = String(value).trim();
  const numeric = typeof value === "number" ? value : Number(raw.replace(/,/g, ""));
  if (!Number.isFinite(numeric)) return raw;

  const code = String(currencyCode || "")
    .trim()
    .toUpperCase();
  if (code) {
    try {
      return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: code,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(numeric);
    } catch {
      // Invalid currency code — fall through to plain decimal.
    }
  }

  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(numeric);
};
