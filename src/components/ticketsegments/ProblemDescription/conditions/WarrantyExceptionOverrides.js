import { REQUEST_REASONS } from "../../../../enums/requestReasons";

const overrideRules = {
  [REQUEST_REASONS.SERVICE_BULLETIN]: {
    require: [
      "serviceBulletin",
      "subject",
      "failureDescription",
      "symptom",
      "failure",
      "dateReceived",
      "dateRepaired",
      "repairDescription",
    ],
    optional: [
      "dateDelivered",
      "atlasCaseNumber",
      "datePreviousRepair",
      "files",
      "reasonForApprovalRequest",
      "approverName",
    ],
    hide: [
      "repairedProductPartNumber",
      "repairedProductDescription",
      "serialNumberForAssociatedPart",
      "caseReferenceNumber",
    ],
  },

  [REQUEST_REASONS.WARRANTY_EXCEPTION_CUSTOMER_SATISFACTION]: {
    require: [
      "subject",
      "reasonForApprovalRequest",
      "approverName",
      "failureDescription",
      "dateRepaired",
    ],
    optional: [
      "atlasCaseNumber",
      "dateDelivered",
      "dateReceived",
      "datePreviousRepair",
      "symptom",
      "failure",
      "repairDescription",
      "files",
    ],
    hide: [
      "repairedProductPartNumber",
      "repairedProductDescription",
      "serialNumberForAssociatedPart",
    ],
    show: ["caseReferenceNumber"],
  },

  [REQUEST_REASONS.PREVIOUS_REPAIR]: {
    require: [
      "subject",
      "failureDescription",
      "repairDescription",
      "symptom",
      "failure",
      "dateReceived",
      "dateRepaired",
      "dateDelivered",
      "atlasCaseNumber",
      "datePreviousRepair",
      "reasonForApprovalRequest",
      "files",
    ],
    optional: ["approverName"],
    hide: [
      "repairedProductPartNumber",
      "repairedProductDescription",
      "serialNumberForAssociatedPart",
      "serviceBulletin",
    ],
    show: ["caseReferenceNumber", "previousAtlasNumber"],
  },

  [REQUEST_REASONS.NEW_DEFECTIVE_SERVICE_PART]: {
    require: [
      "repairedProductPartNumber",
      "repairedProductDescription",
      "subject",
      "failureDescription",
      "dateRepaired",
      "dateDelivered",
      "repairDescription",
    ],
    optional: ["atlasCaseNumber", "datePreviousRepair", "reasonForApprovalRequest", "approverName"],
    hide: [
      "dateReceived",
      "symptom",
      "failure",
      "serialNumberForAssociatedPart",
      "serviceBulletin",
    ],
    show: ["files"],
  },

  [REQUEST_REASONS.WARRANTY_EXCEPTION_SERVICE_PROVIDED_WITHIN_WARRANTY]: {
    show: ["reasonForApprovalRequest"],
  },
};

const WARRANTY_EXCEPTION_FIELD_OVERRIDES = {
  ...overrideRules,
  [REQUEST_REASONS.WARRANTY_EXCEPTION_DISCRETIONARY_REIMBURSEMENT]:
    overrideRules["Customer Satisfaction"],
};

export const warrantyExceptionOverrideRules = Object.entries(
  WARRANTY_EXCEPTION_FIELD_OVERRIDES
).map(([exceptionValue, fieldActions]) => ({
  ruleName: `Warranty Exception: ${exceptionValue}`,
  description: `In case view, when warrantyException is "${exceptionValue}", apply additional field overrides`,
  when: {
    isCaseData: (_, __, formData) =>
      formData?.isCaseData === true &&
      formData?.problemDescription?.warrantyException === exceptionValue,
  },
  then: fieldActions,
}));

export const SUPPORTED_WARRANTY_EXCEPTIONS = Object.keys(WARRANTY_EXCEPTION_FIELD_OVERRIDES);
