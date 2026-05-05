/**
 * Utility functions for draft data operations (filtering, sorting, searching)
 */

/**
 * Filter draft data based on filters and search term
 * @param {Array} draftData - Array of draft objects
 * @param {Object} filters - Filter configuration
 * @param {string} searchTerm - Search term to filter by
 * @returns {Array} Filtered draft data
 */
export const filterDraftData = (draftData, filters, searchTerm) => {
  if (!draftData || draftData.length === 0) {
    return [];
  }

  if (
    !(filters.requestType?.draft === true && filters.requested?.byMe === true)
  ) {
    return [];
  }

  if (searchTerm) {
    const lowerSearchTerm = searchTerm.toLowerCase();
    return draftData.filter((item) => {
      return Object.values(item).some((value) => {
        if (value === null || value === undefined) return false;
        return String(value).toLowerCase().includes(lowerSearchTerm);
      });
    });
  }

  return draftData;
};

/**
 * Sort draft data based on sort key
 * @param {Array} draftData - Array of draft objects
 * @param {string} sortKey - Sort key ("newest" or "oldest")
 * @returns {Array} Sorted draft data
 */
export const sortDraftData = (draftData, sortKey) => {
  if (!draftData || draftData.length === 0) {
    return [];
  }

  const sortedData = [...draftData];

  sortedData.sort((a, b) => {
    const dateA = extractDateFromDateTime(a.dateTime);
    const dateB = extractDateFromDateTime(b.dateTime);

    if (sortKey === "newest") {
      return dateB - dateA;
    }
    return dateA - dateB;
  });

  return sortedData;
};

/**
 * Extract date from dateTime string (handles "Edited- " prefix)
 * @param {string} dateTimeStr - DateTime string from draft data
 * @returns {Date} Date object
 */
const extractDateFromDateTime = (dateTimeStr) => {
  if (!dateTimeStr || dateTimeStr === "--") {
    return new Date(0); // Return epoch for invalid dates
  }

  const cleanDateStr = dateTimeStr.replace(/^Edited-\s*/, "");

  try {
    const date = new Date(cleanDateStr);
    return isNaN(date.getTime()) ? new Date(0) : date;
  } catch (error) {
    return new Date(0);
  }
};

/**
 * Process draft data with filters, search, and sort
 * @param {Array} draftData - Raw draft data
 * @param {Object} filters - Filter configuration
 * @param {string} searchTerm - Search term
 * @param {string} sortKey - Sort key ("newest" or "oldest")
 * @returns {Array} Processed draft data
 */
export const processDraftData = (draftData, filters, searchTerm, sortKey) => {
  const filteredData = filterDraftData(draftData, filters, searchTerm);
  const sortedData = sortDraftData(filteredData, sortKey);
  return sortedData;
};
