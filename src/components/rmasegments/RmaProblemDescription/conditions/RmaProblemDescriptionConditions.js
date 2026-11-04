import { ALL_REQUEST_REASONS, REQUEST_REASONS } from "../../../../enums/requestReasons";
import { CASE_TYPES } from "../../../../enums/caseTypes";
import { isFieldValueProvided } from "../../../../utils/ConditionMatrixUtils/conditionMatrixUtils";
import { checkWarrantyStatus } from "../../../ticketsegments/ProblemDescription/utils/approvalReasonUtils";

/**
 * Product Details returns null/empty `warranties` when there is no coverage.
 * After RMA mapping, null is often normalized to `[]`, so treat both as OOW.
 */
const hasNoProductDetailsWarranties = (productInfo) => {
  if (!productInfo || !("warranties" in productInfo)) return false;
  const { warranties } = productInfo;
  return warranties == null || (Array.isArray(warranties) && warranties.length === 0);
};

/**
 * Serialized OOW for RMA: Product Details warranties null/[], then shared
 * checkWarrantyStatus (policyType, hasExpiredWarranty, date range).
 */
const isSerializedOutOfWarranty = (isSerialized, _formValues, formData) => {
  if (isSerialized !== true) return false;
  const productInfo = formData?.rmaProductInformation;
  if (!productInfo) return false;
  if (hasNoProductDetailsWarranties(productInfo)) return true;
  return checkWarrantyStatus(productInfo);
};

const isRMAReplacement = (resolvedCaseType) => {
  return resolvedCaseType === CASE_TYPES.RMA_REPLACEMENT;
};

const resolveRequestReason = (formValues, formData) =>
  formValues?.requestReason ?? formData?.rmaProblem?.requestReason ?? "";

/**
 * Case view fallback when the API request reason is missing or not handled by the
 * create-flow matrix (new/legacy Salesforce values).
 */
export const isCaseDataWithUnhandledRequestReason = (value, formValues, formData) => {
  const isCaseData = value === true || formData?.isCaseData === true;
  if (!isCaseData) {
    return false;
  }

  const requestReason = resolveRequestReason(formValues, formData);
  if (!isFieldValueProvided(requestReason)) {
    return true;
  }

  return !ALL_REQUEST_REASONS.includes(requestReason.trim());
};

/**
 * Field matrix for the RMA Problem step (Repair and Replacement).
 *
 * `outOfBoxFailure` lives in `rmaCaseType`, not here.
 * Preventive Maintenance's only PRD deviation is hiding Out of Box Failure,
 * which must be handled on the Case type step — not in this matrix.
 */
export const rmaProblemDescriptionConditionMatrix = [
  {
    ruleName: "Base Requirements",
    description:
      "Shared default field set for every Repair and Replacement request reason (PRD FR-7)",
    when: {},
    then: {
      require: [
        "requestReason",
        "subject",
        "failureDescription",
        "symptom",
        "failure",
        "stepsTakenToVerifyFailure",
      ],
      hide: [
        "serviceBulletins",
        "bulletinDescription",
        "reasonForApprovalRequest",
        "approverName",
        "quantity",
        "serialNumberForAssociatedPart",
      ],
      optional: ["caseReferenceNumber", "files"],
    },
  },
  {
    ruleName: "Discretionary Approval / Customer Satisfaction",
    description:
      "Reason for Approval Request is mandatory for Discretionary Approval / Customer Satisfaction",
    when: {
      requestReason: REQUEST_REASONS.DISCRETIONARY_APPROVAL_CUSTOMER_SATISFACTION,
    },
    then: {
      require: ["reasonForApprovalRequest"],
      show: ["reasonForApprovalRequest", "approverName"],
    },
  },
  {
    ruleName: "Service Bulletin",
    description: "A single service bulletin selection is mandatory for Service Bulletin",
    when: {
      requestReason: REQUEST_REASONS.SERVICE_BULLETIN,
    },
    then: {
      require: ["serviceBulletins"],
      show: ["serviceBulletins"],
    },
  },
  {
    ruleName: "Accidental Damage + Not Serialized",
    description:
      "Attachment and TPP serial are required for non-serialized Accidental Damage (PRD V011)",
    when: {
      requestReason: REQUEST_REASONS.ACCIDENTAL_DAMAGE,
      "rmaProductInformation.isSerialized": false,
    },
    then: {
      require: ["files", "serialNumberForAssociatedPart"],
    },
  },
  {
    ruleName: "RMA Replacement Non-Serialized Quantity",
    description: "Quantity is required for non-serialized RMA Replacement products",
    when: {
      "rmaProductInformation.resolvedCaseType": CASE_TYPES.RMA_REPLACEMENT,
      "rmaProductInformation.isSerialized": false,
    },
    then: {
      show: ["quantity"],
      require: ["quantity"],
    },
  },
  {
    ruleName: "Serialized Out of Warranty for RMA Replacement",
    description:
      "Reason for Approval Request is mandatory for serialized out-of-warranty RMA Replacement cases (PRD V010)",
    when: {
      "rmaProductInformation.isSerialized": isSerializedOutOfWarranty,
      "rmaProductInformation.resolvedCaseType": isRMAReplacement,
    },
    then: {
      require: ["reasonForApprovalRequest"],
      show: ["reasonForApprovalRequest", "approverName"],
    },
  },
  {
    ruleName: "Hide Attachment Section",
    description: "When the case view is on, hide attachment section",
    when: {
      hideAttachmentSection: true,
    },
    then: {
      hide: ["files"],
    },
  },
  {
    ruleName: "Steps Taken to Verify Failure optional for Accidental Damage",
    description: "Steps Taken to Verify Failure is optional for Accidental Damage",
    when: {
      requestReason: REQUEST_REASONS.ACCIDENTAL_DAMAGE,
    },
    then: {
      optional: ["stepsTakenToVerifyFailure"],
    },
  },
  {
    ruleName: "Non-Serialized Symptom and Failure Optional",
    description: "Symptom and Failure are optional for non-serialized products",
    when: {
      "rmaProductInformation.isSerialized": false,
      "rmaProductInformation.resolvedCaseType": [CASE_TYPES.RMA_REPLACEMENT, CASE_TYPES.RMA_REPAIR],
    },
    then: {
      optional: ["symptom", "failure"],
    },
  },
  {
    ruleName: "Show populated fields for unhandled RMA request reasons in case view",
    description:
      "When viewing case data with a missing or unrecognized request reason, show default " +
      "fields and reveal any reason-specific values returned by the API",
    when: {
      isCaseData: isCaseDataWithUnhandledRequestReason,
    },
    then: {
      showIfProvided: [
        "reasonForApprovalRequest",
        "approverName",
        "serviceBulletins",
        "serialNumberForAssociatedPart",
      ],
      optional: [
        "requestReason",
        "outOfBoxFailure",
        "subject",
        "failureDescription",
        "symptom",
        "failure",
        "stepsTakenToVerifyFailure",
        "quantity",
        "caseReferenceNumber",
      ],
    },
  },
];
