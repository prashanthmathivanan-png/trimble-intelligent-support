/**
 * Get initials from a name
 * @param {string} name - Full name
 * @returns {string} Initials (up to 2 characters)
 */
export const getInitials = (name, firstNameOnly = false) => {
  if (!name) return "??";
  const trimmedName = name.trim();
  if (!trimmedName) return "??";
  const parts = trimmedName.split(" ").filter((part) => part);
  if (firstNameOnly && parts.length > 0) {
    return parts[0].substring(0, 1).toUpperCase();
  }
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return trimmedName.substring(0, 2).toUpperCase();
};

/**
 * Format date as "DD Month YYYY HH:MM"
 * @param {string} dateString - ISO date string
 * @returns {string} Formatted date e.g., "05 December 2025 13:22"
 */
export const formatDate = (dateString) => {
  if (!dateString) return "";
  const date = new Date(dateString);

  if (Number.isNaN(date.getTime())) return "";

  const pad = (n) => n.toString().padStart(2, "0");

  const day = pad(date.getDate());
  const month = date.toLocaleString("en-US", { month: "long" });
  const year = date.getFullYear();
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());

  return `${day} ${month} ${year} ${hours}:${minutes}`;
};

/**
 * Format date to full date and time
 * @param {string} dateString - ISO date string
 * @returns {string} Formatted full date
 */
export const formatFullDate = (dateString) => {
  if (!dateString) return "";
  const date = new Date(dateString);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleString("en-US", {
    month: "2-digit",
    day: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

/**
 * Format file size in bytes to human-readable format
 * @param {number} bytes - File size in bytes
 * @returns {string} Formatted file size
 */
export const formatFileSize = (bytes) => {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
};

/**
 * Get truncated file name, keeping the extension visible.
 * @param {string} fileName - File name
 * @returns {string} Truncated file name
 */
export const getTruncatedFileName = (fileName) => {
  if (!fileName) return "";
  const maxBaseLength = 10;
  const lastDot = fileName.lastIndexOf(".");
  if (lastDot <= 0 || lastDot === fileName.length - 1) {
    return fileName.length > maxBaseLength
      ? fileName.substring(0, maxBaseLength) + "..."
      : fileName;
  }
  const base = fileName.substring(0, lastDot);
  const ext = fileName.substring(lastDot);
  if (base.length > maxBaseLength) {
    return base.substring(0, maxBaseLength) + "..." + ext;
  }
  return fileName;
};
