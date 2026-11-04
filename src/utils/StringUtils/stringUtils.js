/**
 * Get initials from a name
 * @param {string} name - Full name
 * @param {boolean} firstNameOnly - If true, returns only the first initial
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
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return trimmedName.substring(0, 2).toUpperCase();
};
