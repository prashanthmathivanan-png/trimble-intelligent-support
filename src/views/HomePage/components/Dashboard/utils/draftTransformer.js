/**
 * Transforms draft API response data to table format
 * @param {Array} drafts - Array of draft objects from API
 * @returns {Array} Transformed data for table display
 */
export const transformDraftsToTableData = (drafts) => {
  if (!Array.isArray(drafts)) {
    return [];
  }

  const isStatusSubmitting = (status) => {
    return status === "submitting";
  };

  return drafts.map((draft) => ({
    draftId: draft.draftId,
    caseNumber: "--",
    requestType: isStatusSubmitting(draft.submissionStatus) ? "Submitting..." : "Draft",
    caseType: draft.caseType || "",
    recordType: draft.recordType || draft.routeType || draft.data?.routeType || "",
    progress: "draft",
    status: "--",
    serialNumber: draft.serialNumber || "--",
    partNumber: draft.partNumber || "--",
    contactEmail: draft.requester || "--",
    subject: draft.subject || "--",
    dateTime: draft.updatedDate ? `Edited- ${formatDateTime(draft.updatedDate)}` : "--",
    isSubmitting: isStatusSubmitting(draft.submissionStatus),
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
