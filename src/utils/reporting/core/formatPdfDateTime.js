/**
 * Formats a date/time for PDF reports in UTC.
 * Example: "2026-10-07 13:12 UTC"
 *
 * @param {string|Date|number} dateValue
 * @returns {string}
 */
export const formatPdfDateTime = (dateValue) => {
  if (dateValue == null || dateValue === "") return "";

  const date = dateValue instanceof Date ? dateValue : new Date(dateValue);
  if (Number.isNaN(date.getTime())) {
    return String(dateValue);
  }

  const pad = (value) => String(value).padStart(2, "0");
  const year = date.getUTCFullYear();
  const month = pad(date.getUTCMonth() + 1);
  const day = pad(date.getUTCDate());
  const hours = pad(date.getUTCHours());
  const minutes = pad(date.getUTCMinutes());

  return `${year}-${month}-${day} ${hours}:${minutes} UTC`;
};
