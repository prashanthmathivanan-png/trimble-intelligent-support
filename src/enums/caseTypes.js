import {
  rmaRepairHeaderSections,
  rmaRepairHeaderFields,
  rmaReplaceHeaderSections,
  rmaReplaceHeaderFields,
  rmaUpgradeHeaderSections,
  rmaUpgradeHeaderFields,
  rmaMisshipmentHeaderSections,
  rmaMisshipmentHeaderFields,
  rmaSalesReturnHeaderSections,
  rmaSalesReturnHeaderFields,
} from "../views/TicketView/components/TicketHeader/data/rmaHeaderFields";

export const CASE_TYPES = {
  DEALER_WARRANTY_CLAIM: "Dealer Warranty Claim",
  SUPPORT_TICKET: "Support Ticket",
  RMA_REPAIR: "RMA Repair",
  RMA_REPLACEMENT: "RMA Replacement",
  RMA_UPGRADE: "RMA Upgrade",
  RMA_MISSHIPMENT: "RMA Misshipment",
  RMA_SALES_RETURN: "RMA Sales Return",
  SERVICE_SUPPORT: "Service Support Case",
  ADMINISTRATIVE_ASSISTANCE: "Administrative Assistance",
  REPAIR_ASSISTANCE: "Repair Assistance",
  SERVICE_PARTS_SUPPORT: "Service Parts Support",
};

export const SERVICE_SUPPORT_API_VALUE = "Service Support Case";

export const PRODUCT_WORKFLOW_TYPES = {
  // Service Support Case service-parts lookup (not Support Ticket workflowType=Support).
  SERVICE_SUPPORT: "Service Support",
};

const SERVICE_SUPPORT_CONFIG_BASE = {
  apiValue: SERVICE_SUPPORT_API_VALUE,
  servicePartWorkflowType: PRODUCT_WORKFLOW_TYPES.SERVICE_SUPPORT,
};

const COMMON_OVERLAY_LOADING_MESSAGES = {
  draft: "Saving draft",
  deletingDraft: "Deleting draft",
  case: "Uploading to Salesforce",
};

const COMMON_OVERLAY_SUCCESS_TITLE = "Your request is processed!";
const COMMON_OVERLAY_BUTTON_TEXT = "Got it!";
const COMMON_DRAFT_SAVED_MESSAGE =
  "Draft saved successfully. You can continue editing the draft later.";
const COMMON_DRAFT_DELETED_MESSAGE = "Draft deleted successfully";

// Shared UI text for the RMA flow. RMA_REPAIR and RMA_REPLACEMENT are two
// Salesforce record types the DOA resolver flips between, but the user-facing
// flow is a single "Repair/Replace" experience — so both point at the same block.
const RMA_UI_TEXT = {
  sectionLabels: {
    rmaProductInformation: "Basic Information",
    rmaCaseType: "Request type",
    rmaProblem: "Problem",
    rmaRequestor: "Contact",
  },
  disabledMessages: {
    rmaCaseType: "* Complete your product information to proceed",
    rmaProblem: "* Complete the case type details to proceed",
    rmaRequestor: "* Complete your problem description to proceed",
  },
  loadingMessages: COMMON_OVERLAY_LOADING_MESSAGES,
  overlaySuccessTitle: COMMON_OVERLAY_SUCCESS_TITLE,
  overlayButtonText: COMMON_OVERLAY_BUTTON_TEXT,
  successMessages: {
    draft: COMMON_DRAFT_SAVED_MESSAGE,
    deletingDraft: COMMON_DRAFT_DELETED_MESSAGE,
    case: "Your RMA request is submitted. We will provide your case number shortly",
  },
  draftCreatedToast: "Your RMA request draft was created successfully",
  draftDeletedToast: "Your RMA request draft was deleted successfully",
  draftSaveError: "Failed to save RMA request draft. Please try again.",
  draftDeleteError: "Failed to delete RMA request draft. Please try again.",
  doaExpiryModalTitle: "Replacement eligibility expired",
  doaExpiryModalDescription:
    "The 30-day replacement window for this device has ended. Your request has been updated.",
  doaExpiryModalButtonText: "Got it!",
  submitFailureAfterDraftSave:
    "Failed to submit RMA request, but your draft was saved successfully.",
  submitNotAvailableInfo:
    "Submit is not available yet for this flow. Please save your progress as a draft.",
};

const CASE_UI_TEXT = {
  [CASE_TYPES.DEALER_WARRANTY_CLAIM]: {
    sectionLabels: {
      productInformation: "Basic Information",
      problemDescription: "Problem",
      requestor: "Contact",
      expenses: "Expense",
    },
    disabledMessages: {
      problemDescription: "* Complete your product information to proceed",
      requestor: "* Complete your problem description to proceed",
      expenses: "* Complete your contact details to start adding expenses",
    },
    loadingMessages: COMMON_OVERLAY_LOADING_MESSAGES,
    overlaySuccessTitle: COMMON_OVERLAY_SUCCESS_TITLE,
    overlayButtonText: COMMON_OVERLAY_BUTTON_TEXT,
    successMessages: {
      draft: COMMON_DRAFT_SAVED_MESSAGE,
      deletingDraft: COMMON_DRAFT_DELETED_MESSAGE,
      case: "Your warranty claim is submitted. We will provide your case number shortly",
    },
    draftCreatedToast: "Your warranty claim draft was created successfully",
    draftDeletedToast: "Your warranty claim draft was deleted successfully",
    draftSaveError: "Failed to save warranty claim draft. Please try again.",
    draftDeleteError: "Failed to delete warranty claim draft. Please try again.",
    submitFailureAfterDraftSave:
      "Failed to submit warranty claim ticket, but your draft was saved successfully.",
    submitNotAvailableInfo:
      "Submit is not available yet for this flow. Please save your progress as a draft.",
  },
  [CASE_TYPES.ADMINISTRATIVE_ASSISTANCE]: {
    sectionLabels: {
      serviceProblem: "Problem",
      serviceContact: "Contact",
    },
    disabledMessages: {
      serviceContact: "* Complete the problem details to proceed",
    },
    loadingMessages: COMMON_OVERLAY_LOADING_MESSAGES,
    overlaySuccessTitle: COMMON_OVERLAY_SUCCESS_TITLE,
    overlayButtonText: COMMON_OVERLAY_BUTTON_TEXT,
    successMessages: {
      draft: COMMON_DRAFT_SAVED_MESSAGE,
      deletingDraft: COMMON_DRAFT_DELETED_MESSAGE,
      case: "Your service support ticket is submitted. We will provide your case number shortly",
    },
    draftCreatedToast: "Your Administrative Service Support draft was created successfully",
    draftDeletedToast: "Your Administrative Service Support draft was deleted successfully",
    draftSaveError: "Failed to save Administrative Service Support draft. Please try again.",
    draftDeleteError: "Failed to delete Administrative Service Support draft. Please try again.",
    submitFailureAfterDraftSave:
      "Failed to submit Administrative Service Support ticket, but your draft was saved successfully.",
    submitNotAvailableInfo:
      "Submit is not available yet for Administrative Service Support. Please save your progress as a draft.",
  },
  [CASE_TYPES.REPAIR_ASSISTANCE]: {
    sectionLabels: {
      repairProductInfo: "Basic Information",
      repairProblem: "Problem",
      serviceContact: "Contact",
    },
    disabledMessages: {
      repairProblem: "* Complete your product information to proceed",
      serviceContact: "* Complete the problem details to proceed",
    },
    loadingMessages: COMMON_OVERLAY_LOADING_MESSAGES,
    overlaySuccessTitle: COMMON_OVERLAY_SUCCESS_TITLE,
    overlayButtonText: COMMON_OVERLAY_BUTTON_TEXT,
    successMessages: {
      draft: COMMON_DRAFT_SAVED_MESSAGE,
      deletingDraft: COMMON_DRAFT_DELETED_MESSAGE,
      case: "Your repair service support ticket is submitted. We will provide your case number shortly",
    },
    draftCreatedToast: "Your Repair Service Support draft was created successfully",
    draftDeletedToast: "Your Repair Service Support draft was deleted successfully",
    draftSaveError: "Failed to save Repair Service Support draft. Please try again.",
    draftDeleteError: "Failed to delete Repair Service Support draft. Please try again.",
    submitFailureAfterDraftSave:
      "Failed to submit Repair Service Support ticket, but your draft was saved successfully.",
    submitNotAvailableInfo:
      "Submit is not available yet for Repair Service Support. Please save your progress as a draft.",
  },
  [CASE_TYPES.SUPPORT_TICKET]: {
    sectionLabels: {
      basicInformation: "Basic Information",
      problem: "Problem",
      contact: "Contact",
    },
    disabledMessages: {
      problem: "* Complete your basic information to proceed",
      contact: "* Complete your problem details to proceed",
    },
    loadingMessages: COMMON_OVERLAY_LOADING_MESSAGES,
    overlaySuccessTitle: COMMON_OVERLAY_SUCCESS_TITLE,
    overlayButtonText: COMMON_OVERLAY_BUTTON_TEXT,
    successMessages: {
      draft: COMMON_DRAFT_SAVED_MESSAGE,
      deletingDraft: COMMON_DRAFT_DELETED_MESSAGE,
      case: "Your Support Ticket is submitted. We will provide your case number shortly",
    },
    draftCreatedToast: "Your Support Ticket draft was created successfully",
    draftDeletedToast: "Your Support Ticket draft was deleted successfully",
    draftSaveError: "Failed to save Support Ticket draft. Please try again.",
    draftDeleteError: "Failed to delete Support Ticket draft. Please try again.",
    submitFailureAfterDraftSave:
      "Failed to submit Support Ticket, but your draft was saved successfully",
    submitNotAvailableInfo:
      "Submit is not available yet for this flow. Please save your progress as a draft.",
  },
  [CASE_TYPES.SERVICE_PARTS_SUPPORT]: {
    sectionLabels: {
      servicePartsRequestType: "Request type",
      serviceContact: "Contact",
      servicePartsSupportProblem: "Problem",
    },
    disabledMessages: {
      serviceContact: "* Complete the request type to proceed",
      servicePartsSupportProblem: "* Complete your contact details to proceed",
    },
    loadingMessages: COMMON_OVERLAY_LOADING_MESSAGES,
    overlaySuccessTitle: COMMON_OVERLAY_SUCCESS_TITLE,
    overlayButtonText: COMMON_OVERLAY_BUTTON_TEXT,
    successMessages: {
      draft: COMMON_DRAFT_SAVED_MESSAGE,
      deletingDraft: COMMON_DRAFT_DELETED_MESSAGE,
      case: "Your Service Parts Support ticket is submitted. We will provide your case number shortly",
    },
    draftCreatedToast: "Your Service Parts Support draft was created successfully",
    draftDeletedToast: "Your Service Parts Support draft was deleted successfully",
    draftSaveError: "Failed to save Service Parts Support draft. Please try again.",
    draftDeleteError: "Failed to delete Service Parts Support draft. Please try again.",
    submitFailureAfterDraftSave:
      "Failed to submit Service Parts Support ticket, but your draft was saved successfully.",
  },
  [CASE_TYPES.RMA_REPAIR]: RMA_UI_TEXT,
  [CASE_TYPES.RMA_REPLACEMENT]: RMA_UI_TEXT,
  [CASE_TYPES.RMA_UPGRADE]: RMA_UI_TEXT,
  [CASE_TYPES.RMA_MISSHIPMENT]: RMA_UI_TEXT,
  [CASE_TYPES.RMA_SALES_RETURN]: RMA_UI_TEXT,
};

// Shared config for the RMA flow. Both classifications resolve to the same
// route, sections, and filterKey — only key, apiValue and recordType differ so
// that Salesforce filtering / draft rehydration can distinguish them.
const RMA_CONFIG_BASE = {
  route: "/rma-request",
  sections: ["rmaProductInformation", "rmaCaseType", "rmaProblem", "rmaRequestor"],
  filterKey: "rmaDefectivePart",
  draftConfig: {
    attachmentSections: ["rmaProblem"],
    fileSections: [{ name: "rmaProblem", label: "Problem", dataKey: "rmaProblem" }],
    includeExpenseAttachments: false,
  },
  uiText: RMA_UI_TEXT,
};

export const CASE_TYPE_CONFIG = {
  [CASE_TYPES.DEALER_WARRANTY_CLAIM]: {
    key: "dealerWarrantyClaim",
    label: "Warranty Claim",
    route: "/warranty-claim-request",
    sections: ["productInformation", "problemDescription", "requestor", "expenses"],
    filterKey: "warrantyClaim",
    apiValue: "Dealer Warranty Claim",
    viewCaseHeading: "Warranty Claim Case",
    draftConfig: {
      attachmentSections: ["problemDescription", "expenses"],
      fileSections: [
        { name: "problemDescription", label: "Problem Description", dataKey: "problemDescription" },
      ],
      includeExpenseAttachments: true,
    },
    uiText: CASE_UI_TEXT[CASE_TYPES.DEALER_WARRANTY_CLAIM],
  },
  [CASE_TYPES.ADMINISTRATIVE_ASSISTANCE]: {
    ...SERVICE_SUPPORT_CONFIG_BASE,
    key: "administrativeAssistance",
    label: "Service Support",
    route: "/service-admin-support",
    sections: ["serviceProblem", "serviceContact"],
    filterKey: "administrativeAssistance",
    viewCaseHeading: "Administrative Support Case",
    recordType: "Administrative Assistance",
    draftConfig: {
      attachmentSections: ["serviceProblem"],
      fileSections: [
        { name: "serviceProblem", label: "Service Problem", dataKey: "serviceProblem" },
      ],
      includeExpenseAttachments: false,
    },
    uiText: CASE_UI_TEXT[CASE_TYPES.ADMINISTRATIVE_ASSISTANCE],
  },
  [CASE_TYPES.REPAIR_ASSISTANCE]: {
    ...SERVICE_SUPPORT_CONFIG_BASE,
    key: "repairAssistance",
    label: "Service Support",
    route: "/repair-support",
    sections: ["repairProductInfo", "repairProblem", "serviceContact"],
    filterKey: "repairAssistance",
    viewCaseHeading: "Repair Service Support Case",
    recordType: "Repair Assistance",
    draftConfig: {
      attachmentSections: ["repairProblem"],
      fileSections: [{ name: "repairProblem", label: "Repair Problem", dataKey: "repairProblem" }],
      includeExpenseAttachments: false,
    },
    uiText: CASE_UI_TEXT[CASE_TYPES.REPAIR_ASSISTANCE],
  },
  [CASE_TYPES.SUPPORT_TICKET]: {
    key: "supportTicket",
    label: "Support",
    route: "/support-request",
    sections: ["basicInformation", "problem", "contact"],
    filterKey: "supportCase",
    apiValue: "Support Case",
    viewCaseHeading: "Technical Support Case",
    draftConfig: {
      attachmentSections: ["problem"],
      fileSections: [{ name: "problem", label: "Problem", dataKey: "problem" }],
      includeExpenseAttachments: false,
    },
    uiText: CASE_UI_TEXT[CASE_TYPES.SUPPORT_TICKET],
  },
  [CASE_TYPES.SERVICE_PARTS_SUPPORT]: {
    key: "servicePartsSupport",
    label: "Service Parts Support",
    route: "/service-parts-support",
    sections: ["servicePartsRequestType", "serviceContact", "servicePartsSupportProblem"],
    filterKey: "servicePartsSupport",
    apiValue: "Service Parts Support",
    viewCaseHeading: "Service Parts Support Case",
    draftConfig: {
      attachmentSections: ["servicePartsSupportProblem"],
      fileSections: [
        {
          name: "servicePartsSupportProblem",
          label: "Problem",
          dataKey: "servicePartsSupportProblem",
        },
      ],
      includeExpenseAttachments: false,
    },
    uiText: CASE_UI_TEXT[CASE_TYPES.SERVICE_PARTS_SUPPORT],
  },
  [CASE_TYPES.RMA_REPAIR]: {
    ...RMA_CONFIG_BASE,
    key: "rmaRepair",
    label: "Return Material Authorization",
    apiValue: "RMA Repair",
    recordType: "RMA Repair",
    viewCaseHeading: "Repair Case",
    // View-case header: resolution details + warranty-style expense summary.
    headerSections: rmaRepairHeaderSections,
    headerFields: rmaRepairHeaderFields,
    viewSections: [
      "rmaProductInformation",
      "rmaCaseType",
      "rmaProblem",
      "rmaRequestor",
      "rmaExpenses",
    ],
  },
  [CASE_TYPES.RMA_REPLACEMENT]: {
    ...RMA_CONFIG_BASE,
    key: "rmaReplacement",
    label: "Return Material Authorization",
    apiValue: "RMA Replacement",
    recordType: "RMA Replacement",
    viewCaseHeading: "Replace Case",
    // View-case header: resolution/order details only, no expense summary.
    headerSections: rmaReplaceHeaderSections,
    headerFields: rmaReplaceHeaderFields,
  },
  [CASE_TYPES.RMA_UPGRADE]: {
    ...RMA_CONFIG_BASE,
    key: "rmaUpgrade",
    label: "RMA - Repair / Return",
    apiValue: "RMA Upgrade",
    recordType: "RMA Upgrade",
    viewCaseHeading: "Tech Upgrade Case",
    // Misshipment-style review shell; rmaProblem swaps to UpgradeProblemDescription.
    viewSections: ["rmaProductInformation", "rmaCaseType", "rmaProblem", "rmaRequestor"],
    uiText: RMA_UI_TEXT,
    headerSections: rmaUpgradeHeaderSections,
    headerFields: rmaUpgradeHeaderFields,
  },
  [CASE_TYPES.RMA_MISSHIPMENT]: {
    ...RMA_CONFIG_BASE,
    key: "rmaMisshipment",
    label: "RMA - Repair / Return",
    apiValue: "RMA Misshipment",
    recordType: "RMA Misshipment",
    viewCaseHeading: "RMA Misshipment Case",
    headerSections: rmaMisshipmentHeaderSections,
    headerFields: rmaMisshipmentHeaderFields,
  },
  [CASE_TYPES.RMA_SALES_RETURN]: {
    ...RMA_CONFIG_BASE,
    key: "rmaSalesReturn",
    label: "RMA - Repair / Return",
    apiValue: "RMA Sales Return",
    recordType: "RMA Sales Return",
    viewCaseHeading: "Sales Return Case",
    headerSections: rmaSalesReturnHeaderSections,
    headerFields: rmaSalesReturnHeaderFields,
  },
};

export const VALID_API_CASE_TYPES = Object.values(CASE_TYPE_CONFIG).map((c) => c.apiValue);

export const getCaseTypeByApiValue = (apiValue) =>
  Object.values(CASE_TYPE_CONFIG).find((c) => c.apiValue === apiValue);

export const getCaseTypeByRecordType = (recordType) =>
  Object.values(CASE_TYPE_CONFIG).find((c) => c.recordType === recordType);

const LEGACY_API_VALUE_ALIASES = {
  ServiceRequest: SERVICE_SUPPORT_API_VALUE,
  "RMA Mis-Shipment": CASE_TYPES.RMA_MISSHIPMENT,
};

const RMA_CASE_TYPES = new Set([
  CASE_TYPES.RMA_REPAIR,
  CASE_TYPES.RMA_REPLACEMENT,
  CASE_TYPES.RMA_UPGRADE,
  CASE_TYPES.RMA_MISSHIPMENT,
  CASE_TYPES.RMA_SALES_RETURN,
]);
const RMA_DEFECTIVE_PART_TYPES = new Set([CASE_TYPES.RMA_REPAIR, CASE_TYPES.RMA_REPLACEMENT]);
const RMA_CASE_TYPE_SELECTION_ALIASES = {
  "Tech Upgrade": CASE_TYPES.RMA_UPGRADE,
  "Repair/Replace": CASE_TYPES.RMA_REPAIR,
};
const SERVICE_SUPPORT_SUBFLOWS = new Set([
  CASE_TYPES.ADMINISTRATIVE_ASSISTANCE,
  CASE_TYPES.REPAIR_ASSISTANCE,
]);

export const isRmaCaseType = (caseType) => RMA_CASE_TYPES.has(caseType);
export const isRmaDefectivePartCaseType = (caseType) => RMA_DEFECTIVE_PART_TYPES.has(caseType);
export const isRmaMisshipmentCaseType = (caseType) =>
  caseType === CASE_TYPES.RMA_MISSHIPMENT || caseType === "RMA Mis-Shipment";
export const normalizeRmaCaseTypeSelection = (caseType) =>
  RMA_CASE_TYPE_SELECTION_ALIASES[caseType] || caseType;
export const isRmaUpgradeCaseType = (caseType) =>
  normalizeRmaCaseTypeSelection(caseType) === CASE_TYPES.RMA_UPGRADE;
export const isRmaSalesReturnCaseType = (caseType) => caseType === CASE_TYPES.RMA_SALES_RETURN;
export const isRmaNonDefectiveCaseType = (caseType) =>
  isRmaMisshipmentCaseType(caseType) || isRmaSalesReturnCaseType(caseType);
export const getResolvedRmaCaseType = (formData = {}, fallbackCaseType = "") => {
  const fromCaseTypeSection =
    formData?.rmaCaseType?.resolvedCaseType || formData?.rmaCaseType?.selectedCaseType;
  if (typeof fromCaseTypeSection === "string" && fromCaseTypeSection.trim()) {
    return normalizeRmaCaseTypeSelection(fromCaseTypeSection);
  }
  const fromProductInfo = formData?.rmaProductInformation?.resolvedCaseType;
  if (typeof fromProductInfo === "string" && fromProductInfo.trim()) {
    return normalizeRmaCaseTypeSelection(fromProductInfo);
  }
  return normalizeRmaCaseTypeSelection(fallbackCaseType);
};
export const isServiceSupportSubflow = (caseType) => SERVICE_SUPPORT_SUBFLOWS.has(caseType);
export const isServicePartsSupportCaseType = (caseType) =>
  caseType === CASE_TYPES.SERVICE_PARTS_SUPPORT;
export const isSupportCaseType = (caseType) =>
  caseType === CASE_TYPE_CONFIG[CASE_TYPES.SUPPORT_TICKET]?.apiValue;

/** Returns v2 workflowType for Service Support Case service-parts fallback only. */
export const getServicePartWorkflowType = (caseType) => {
  if (!isServiceSupportSubflow(caseType)) return undefined;
  return getCaseTypeConfig(caseType)?.servicePartWorkflowType;
};

/**
 * Maps internal case type to the value accepted by product-management/details.
 * Service Support subflows use record types in the UI but the API expects apiValue.
 */
export const getProductDetailsCaseType = (caseType) => {
  if (isServiceSupportSubflow(caseType)) {
    return SERVICE_SUPPORT_API_VALUE;
  }
  return caseType;
};

export const resolveCaseTypeConfig = (apiValue, recordType) => {
  if (recordType) {
    const byRecord = getCaseTypeByRecordType(recordType);
    if (byRecord) return byRecord;
  }
  const resolved = getCaseTypeByApiValue(apiValue);
  if (resolved) return resolved;
  const aliased = LEGACY_API_VALUE_ALIASES[apiValue];
  return aliased ? getCaseTypeByApiValue(aliased) : undefined;
};

export const getCaseTypeConfig = (caseType) =>
  CASE_TYPE_CONFIG[caseType] || getCaseTypeByApiValue(caseType);

export const getCanonicalCaseType = (caseType, recordType) => {
  if (!caseType) return caseType;
  if (CASE_TYPE_CONFIG[caseType]) return caseType;

  const resolved = resolveCaseTypeConfig(caseType, recordType);
  if (!resolved) return caseType;

  const canonicalKey = Object.keys(CASE_TYPE_CONFIG).find(
    (key) => CASE_TYPE_CONFIG[key] === resolved
  );
  return canonicalKey || caseType;
};

export const getCaseUiText = (caseType) =>
  getCaseTypeConfig(caseType)?.uiText || CASE_TYPE_CONFIG[CASE_TYPES.DEALER_WARRANTY_CLAIM]?.uiText;

export const getCaseViewHeading = (caseType) =>
  getCaseTypeConfig(caseType)?.viewCaseHeading || "Case";

export const getAllCaseTypes = () => Object.values(CASE_TYPE_CONFIG);

export const getCaseTypeByFilterKey = (filterKey) =>
  Object.values(CASE_TYPE_CONFIG).find((c) => c.filterKey === filterKey);
