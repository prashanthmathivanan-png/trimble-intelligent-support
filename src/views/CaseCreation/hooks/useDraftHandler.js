import { useDraftHandler as useDraftHandlerBase } from "../../../hooks/DraftHandler/useDraftHandler";
import {
  CASE_TYPES,
  getCanonicalCaseType,
  getCaseTypeConfig,
  isRmaCaseType,
  isRmaMisshipmentCaseType,
  normalizeRmaCaseTypeSelection,
} from "../../../enums/caseTypes";
import { getEffectiveRmaCaseType } from "../../../utils/RmaCaseTypeHelpers/rmaCaseTypeHelpers";

const DEFAULT_DRAFT_CONFIG = {
  attachmentSections: ["problemDescription", "expenses"],
  fileSections: [
    { name: "problemDescription", label: "Problem Description", dataKey: "problemDescription" },
  ],
  includeExpenseAttachments: true,
};

const buildFileSectionsFromConfig = (formData, draftConfig) => {
  const configuredSections = Array.isArray(draftConfig?.fileSections)
    ? draftConfig.fileSections
    : [];

  const fileSections = configuredSections.map((section) => ({
    name: section.name,
    label: section.label,
    files: formData?.[section.dataKey]?.files || [],
  }));

  if (draftConfig?.includeExpenseAttachments && formData.expenses?.chargesTable) {
    formData.expenses.chargesTable.forEach((charge, index) => {
      if (!charge.attachments) return;
      const attachmentFiles = Array.isArray(charge.attachments)
        ? charge.attachments
        : [charge.attachments];

      fileSections.push({
        name: `expense${index}`,
        label: `Expense ${index + 1}`,
        files: attachmentFiles,
      });
    });
  }

  return fileSections;
};

const toPersistedRmaCaseType = (value) => {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  if (!trimmed) return "";
  const normalizedSelection = normalizeRmaCaseTypeSelection(trimmed);

  const canonical = isRmaMisshipmentCaseType(normalizedSelection)
    ? CASE_TYPES.RMA_MISSHIPMENT
    : getCanonicalCaseType(normalizedSelection);

  return isRmaCaseType(canonical) ? canonical : "";
};

/**
 * For the RMA flow, persist the current classification (Repair / Replacement /
 * Misshipment) instead of the static route type the form opened with. Prefer a
 * non-empty resolved type (including `rmaProductInformation` during DOA hydration),
 * then the Case Type picker, then the route type so save is not blocked.
 * All other case types keep the original constant behavior.
 * @param {Object} formData - The form data from the state machine context
 * @param {string} caseType - The static case type the form was opened with
 * @param {Object} config - Resolved `CASE_TYPE_CONFIG` entry for `caseType`
 * @returns {string} The case type to send to the drafts API
 */
const getEffectiveCaseType = (formData, caseType, config) => {
  if (config?.filterKey !== "rmaDefectivePart") return caseType;

  return (
    toPersistedRmaCaseType(getEffectiveRmaCaseType(formData)) ||
    toPersistedRmaCaseType(formData?.rmaCaseType?.selectedCaseType) ||
    CASE_TYPES.RMA_REPAIR
  );
};

/**
 * Case creation draft handler — delegates to the shared draft handler with
 * case-creation-specific attachment and file section configuration.
 * @param {Object} formData - The form data from the state machine context
 * @param {string} draftId - The draft ID for updates/deletes
 * @param {string} caseType - The case type for draft creation/updates
 * @returns {Object} - { saveDraft, deleteDraft, isLoading, error }
 */
export const useDraftHandler = (formData, draftId, caseType = CASE_TYPES.DEALER_WARRANTY_CLAIM) => {
  const config = getCaseTypeConfig(caseType);
  const draftConfig = config?.draftConfig || DEFAULT_DRAFT_CONFIG;
  const effectiveCaseType = getEffectiveCaseType(formData, caseType, config);

  return useDraftHandlerBase(formData, draftId, effectiveCaseType, {
    attachmentSections: draftConfig.attachmentSections || [],
    buildFileSections: (latestFormData) => buildFileSectionsFromConfig(latestFormData, draftConfig),
  });
};
