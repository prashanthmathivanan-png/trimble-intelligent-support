/**
 * Date Utility Functions
 *
 * Shared utilities for date formatting and manipulation across the application
 */

/**
 * Convert date to specified format
 * @param {string|Date} date - Date string or Date object to format
 * @param {string} format - Output format ("default" for ISO YYYY-MM-DD, "dd month yyyy" for readable format)
 * @returns {string} Formatted date string, or empty string if date is invalid
 *
 * @example
 * convertDateFormat("2024-01-15") // "2024-01-15"
 * convertDateFormat("2024-01-15", "dd month yyyy") // "15 January 2024"
 */
export const convertDateFormat = (date, format = "default") => {
  if (!date) return "";
  const d = new Date(date);
  if (isNaN(d)) return "";

  const year = d.getFullYear();
  const monthIdx = d.getMonth();
  const day = String(d.getDate()).padStart(2, "0");

  if (format === "dd month yyyy") {
    const monthName = d.toLocaleString("en-GB", { month: "long" });
    return `${day} ${monthName} ${year}`;
  }

  return `${year}-${String(monthIdx + 1).padStart(2, "0")}-${day}`;
};

export default {
  convertDateFormat,
};
