import {
  matchesAnyProblemType,
  matchesProblemType,
  PROBLEM_TYPES,
  QUANTITY_OPTIONAL_PROBLEM_TYPES,
  QUANTITY_REQUIRED_PROBLEM_TYPES,
} from "../../../../enums/problemTypes";
import { isFieldValueProvided } from "../../../../utils/ConditionMatrixUtils/conditionMatrixUtils";

const MISSHIPMENT_DETAIL_FIELDS = [
  "subject",
  "description",
  "deliveryShipNumber",
  "quantity",
  "caseReferenceNumber",
  "files",
];

const ALL_PROBLEM_TYPES = Object.values(PROBLEM_TYPES);

const resolveProblemType = (formValues, formData) =>
  formValues?.problemType ?? formData?.rmaProblem?.problemType ?? "";

export const isApplicableMisshipmentType = (value, formData) => {
  if (!value) return false;
  return !(
    matchesProblemType(value, PROBLEM_TYPES.WRONG_SERIAL_NUMBER) &&
    formData?.rmaProductInformation?.isSerialized === false
  );
};

/**
 * Case view fallback when the API problem type is missing or not handled by the
 * create-flow matrix (new/legacy Salesforce values).
 */
export const isCaseDataWithUnhandledProblemType = (value, formValues, formData) => {
  const isCaseData = value === true || formData?.isCaseData === true;
  if (!isCaseData) {
    return false;
  }

  const problemType = resolveProblemType(formValues, formData);
  if (!isFieldValueProvided(problemType)) {
    return true;
  }

  return !matchesAnyProblemType(problemType, ALL_PROBLEM_TYPES);
};

export const rmaMisshipmentProblemConditionMatrix = [
  {
    ruleName: "Misshipment base",
    description: "Only Problem Type is shown until a value is selected",
    when: {},
    then: {
      require: ["problemType"],
      hide: MISSHIPMENT_DETAIL_FIELDS,
    },
  },
  {
    ruleName: "Wrong serial number not applicable",
    description: "Hide all detail fields when a stale serialized-only type is selected",
    when: {
      problemType: (value) => matchesProblemType(value, PROBLEM_TYPES.WRONG_SERIAL_NUMBER),
      "rmaProductInformation.isSerialized": false,
    },
    then: {
      hide: MISSHIPMENT_DETAIL_FIELDS,
    },
  },
  {
    ruleName: "Misshipment common fields",
    description: "Subject, Description, and Delivery/Ship Number are required for applicable types",
    when: {
      problemType: (value, _formValues, formData) => isApplicableMisshipmentType(value, formData),
    },
    then: {
      require: ["subject", "description", "deliveryShipNumber"],
      show: ["caseReferenceNumber"],
      optional: ["caseReferenceNumber"],
    },
  },
  {
    ruleName: "Hide quantity on serialized flow",
    when: {
      "rmaProductInformation.isSerialized": true,
    },
    then: {
      hide: ["quantity"],
    },
  },
  {
    ruleName: "Quantity required for discrepancy types",
    when: {
      "rmaProductInformation.isSerialized": false,
      problemType: (value) => matchesAnyProblemType(value, QUANTITY_REQUIRED_PROBLEM_TYPES),
    },
    then: {
      require: ["quantity"],
    },
  },
  {
    ruleName: "Quantity optional for other non-serialized types",
    when: {
      "rmaProductInformation.isSerialized": false,
      problemType: (value) => matchesAnyProblemType(value, QUANTITY_OPTIONAL_PROBLEM_TYPES),
    },
    then: {
      show: ["quantity"],
      optional: ["quantity"],
    },
  },
  {
    ruleName: "Damaged package evidence required",
    when: {
      problemType: (value) => matchesProblemType(value, PROBLEM_TYPES.DAMAGED_SHIPMENT),
    },
    then: {
      require: ["files"],
    },
  },
  {
    ruleName: "Attachment optional",
    when: {
      problemType: (value, _formValues, formData) =>
        isApplicableMisshipmentType(value, formData) &&
        !matchesProblemType(value, PROBLEM_TYPES.DAMAGED_SHIPMENT),
    },
    then: {
      show: ["files"],
      optional: ["files"],
    },
  },
  {
    ruleName: "Show populated fields for unhandled misshipment problem types in case view",
    description:
      "When viewing case data with a missing or unrecognized problem type, show default " +
      "fields and reveal any type-specific values returned by the API",
    when: {
      isCaseData: isCaseDataWithUnhandledProblemType,
    },
    then: {
      show: ["subject", "description", "deliveryShipNumber", "caseReferenceNumber", "files"],
      showIfProvided: ["quantity"],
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
];
