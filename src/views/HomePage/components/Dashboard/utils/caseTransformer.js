/**
 * Transforms case API response data to table format
 * @param {Array} cases - Array of case objects from API
 * @returns {Array} Transformed data for table display
 */
export const transformCasesToTableData = (cases) => {
  if (!Array.isArray(cases)) {
    return [];
  }

  return cases.map((caseItem) => ({
    caseId: caseItem.caseId || caseItem.id,
    caseNumber: caseItem.caseNumber || "--",
    requestType: caseItem.requestType || caseItem.caseType || "--",
    progress: caseItem.progress || "--",
    status: caseItem.status || "--",
    serialNumber: caseItem.serialNumber || "--",
    partNumber: caseItem.partNumber || "--",
    contactEmail: caseItem.requester || "--",
    subject: caseItem.subject || "--",
    submittedAt: caseItem.submittedAt || null,
    dateTime: caseItem.submittedAt ? formatDateTime(caseItem.submittedAt) : "--",
  }));
};

/**
 * Format date and time for display
 * @param {string|Date} dateValue - Date value to format
 * @returns {string} Formatted date string or "--"
 */
const formatDateTime = (dateValue) => {
  if (!dateValue) {
    return "--";
  }

  try {
    const date = new Date(dateValue);

    if (isNaN(date.getTime())) {
      return "--";
    }

    const dateStr = date.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

    const timeStr = date.toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });

    return `${dateStr} ${timeStr}`;
  } catch {
    return "--";
  }
};
