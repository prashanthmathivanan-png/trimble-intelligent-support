import { getCaseTypeConfig, getCaseViewHeading } from "../../../enums/caseTypes";
import { ticketHeaderFields } from "../../../views/TicketView/components/TicketHeader/data/TicketHeaderFields";

/** Currency / resolution sections always surfaced when present on ticketData. */
const CURRENCY_SECTION_KEYS = ["resolution", "expenses", "rmaExpenses"];

/**
 * Only TicketHeader UI fields are exported for resolution — matching the
 * on-screen header and avoiding logic/union-blob keys from other subtypes.
 */
const filterResolutionForCaseType = (resolution = {}, caseType = "") => {
  const headerFields = getCaseTypeConfig(caseType)?.headerFields || ticketHeaderFields;
  if (!Array.isArray(headerFields) || headerFields.length === 0) {
    return resolution;
  }

  const filtered = {};
  headerFields.forEach((field) => {
    if (!field?.id || !Object.prototype.hasOwnProperty.call(resolution, field.id)) return;
    filtered[field.id] = resolution[field.id];
  });
  return filtered;
};

/**
 * Normalizes View Case `ticketData` into the shared PDF export model.
 * Does not include comments, emails, or attachments.
 */
export const normalizeFromTicketData = (ticketData = {}, caseType = "") => {
  const config = getCaseTypeConfig(caseType);
  const sectionKeys = config?.viewSections || config?.sections || [];
  const sections = {};

  sectionKeys.forEach((key) => {
    if (ticketData[key] != null) {
      sections[key] = ticketData[key];
    }
  });

  CURRENCY_SECTION_KEYS.forEach((key) => {
    if (ticketData[key] != null && !sections[key]) {
      sections[key] = ticketData[key];
    }
  });

  if (sections.resolution) {
    sections.resolution = filterResolutionForCaseType(sections.resolution, caseType);
  }

  const documentId = ticketData.caseNumber || "";
  const heading = getCaseViewHeading(caseType);

  return {
    source: "case",
    documentId,
    caseType,
    title: documentId ? `${heading} #${documentId}` : heading,
    statusLabel: ticketData.externalCaseStatus || ticketData.status || "",
    meta: {
      origin: ticketData.origin || "",
      mtpCaseNumber: ticketData.mtpCaseNumber || "",
      submittedAt: ticketData.submittedAt || "",
    },
    sections,
  };
};
