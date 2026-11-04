import { SERVICE_SUPPORT_API_VALUE, getAllCaseTypes } from "../../../../../enums/caseTypes";

/**
 * Extract date from dateTime string for client-side sorting if needed
 * @param {string} dateTimeStr - DateTime string from case data
 * @returns {Date} Date object
 */
export const extractDateFromDateTime = (dateTimeStr) => {
  if (!dateTimeStr || dateTimeStr === "--") {
    return new Date(0);
  }

  const cleanDateStr = dateTimeStr.replace(/^Edited-\s*/, "");

  try {
    const date = new Date(cleanDateStr);
    return isNaN(date.getTime()) ? new Date(0) : date;
  } catch {
    return new Date(0);
  }
};

/**
 * Maximum number of status options that can be selected before omitting from API
 * @const {number}
 */
const MAX_STATUS_SELECTIONS = 21;

/**
 * Build API filter parameters from UI filter state
 * Filters out "Draft" types as they are handled separately on client-side
 *
 * @param {Object} filters - Filter state from UI
 * @param {Object} [filters.requestType] - Request type filters
 * @param {Object} [filters.status] - Status filters
 * @param {Object} [filters.requested] - Requester filters
 * @returns {Object} API-compatible filter parameters
 */
export const buildCaseFilters = (filters) => {
  const apiParams = {};

  if (filters.requestType) {
    const selectedTypes = Object.entries(filters.requestType)
      .filter(([_, isSelected]) => isSelected)
      .map(([key]) => mapRequestTypeToAPI(key))
      .flat()
      .filter((type) => type && type !== "Draft");

    if (selectedTypes.length > 0) {
      apiParams.requestTypes = Array.from(new Set(selectedTypes));
    }
  }

  if (filters.status) {
    const selectedStatuses = Object.entries(filters.status)
      .filter(([_, isSelected]) => isSelected)
      .map(([key]) => mapStatusToAPI(key))
      .filter((status) => status !== "Draft");

    if (selectedStatuses.length > 0 && selectedStatuses.length < MAX_STATUS_SELECTIONS) {
      apiParams.statuses = selectedStatuses;
    }
  }

  if (filters.requested) {
    if (filters.requested.byMe && !filters.requested.byOther) {
      apiParams.requestedByMe = true;
      apiParams.requestedByOthers = false;
    } else if (!filters.requested.byMe && filters.requested.byOther) {
      apiParams.requestedByMe = false;
      apiParams.requestedByOthers = true;
    } else if (filters.requested.byMe && filters.requested.byOther) {
      apiParams.requestedByMe = true;
      apiParams.requestedByOthers = true;
    }
  }

  return apiParams;
};

/**
 * Map UI request type keys to API request type values.
 * Looks up case types from the registry; falls back to the key itself for non-case-type filters (e.g. "draft").
 * @param {string} uiKey - UI filter key
 * @returns {string} API request type value
 */
const getCaseTypeByKey = (key) => {
  return getAllCaseTypes().find((ct) => ct.key === key);
};

const mapRequestTypeToAPI = (uiKey) => {
  if (uiKey === "draft") return "Draft";
  if (uiKey === "repairAssistance") return null;
  if (uiKey === "servicePartsSupport") return null; // temporary: exclude from get-all-cases
  const config = getCaseTypeByKey(uiKey);
  if (uiKey === "administrativeAssistance") {
    return SERVICE_SUPPORT_API_VALUE;
  }
  return config?.apiValue || null;
};

/**
 * Map UI status keys to API status values
 * API expects: Rejected, Waiting On Customer, Closed, Approved, New, In-Progress, Escalated
 * @param {string} uiKey - UI filter key
 * @returns {string} API status value
 */
const mapStatusToAPI = (uiKey) => {
  const mapping = {
    new: "New",
    inProgress: "In-Progress",
    approved: "Approved",
    rejected: "Rejected",
    waitingOnCustomer: "Waiting On Customer",
    escalated: "Escalated",
    closed: "Closed",
    open: "Open",
    authorized: "Authorized",
    pendingParts: "Pending Parts",
    repairComplete: "Repair Complete",
    pending: "Pending",
    reviewInProgress: "Review in progress",
    solutionProvided: "Solution Provided",
    expired: "Expired",
    awaitingEstimateApproval: "Awaiting Estimate Approval",
    needInfo: "Need Info",
    additionalInfoRequired: "Additional Info Required",
    resolved: "Resolved",
    onHold: "On Hold",
    waitingOnReturn: "Waiting on Return",
  };
  return mapping[uiKey] || uiKey;
};

/**
 * Determine if filters should show drafts
 * @param {Object} filters - Filter state from UI
 * @returns {boolean} True if drafts should be shown
 */
export const shouldShowDrafts = (filters) => {
  return filters.requestType?.draft === true && filters.requested?.byMe === true;
};

/**
 * Determine if filters should show cases
 * @param {Object} filters - Filter state from UI
 * @returns {boolean} True if cases should be shown
 */
export const shouldShowCases = (filters) => {
  if (!filters.requestType) return false;

  const hasNonDraftTypes = Object.entries(filters.requestType).some(([key, isSelected]) => {
    if (!isSelected || key === "draft") return false;
    const mappedType = mapRequestTypeToAPI(key);
    return Boolean(mappedType && mappedType !== "Draft");
  });

  return hasNonDraftTypes;
};
