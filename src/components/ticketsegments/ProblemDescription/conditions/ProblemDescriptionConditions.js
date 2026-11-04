import { REQUEST_REASONS, REPAIR_REQUEST_REASONS } from "../../../../enums/requestReasons";
import { EMPTY_FIELD_PLACEHOLDER } from "../../../../enums/constants";
import { checkWarrantyStatus, checkDateThreshold } from "../utils/approvalReasonUtils";
import { warrantyExceptionOverrideRules } from "./WarrantyExceptionOverrides";
import { isFieldValueProvided } from "../../../../utils/ConditionMatrixUtils/conditionMatrixUtils";

const resolveRequestReason = (formValues, formData) =>
  formValues?.requestReason ?? formData?.problemDescription?.requestReason ?? "";

const resolveWarrantyException = (formValues, formData) =>
  formValues?.warrantyException ?? formData?.problemDescription?.warrantyException ?? "";

export const isCaseDataWithMissingReasonAndException = (_, formValues, formData) => {
  if (formData?.isCaseData !== true) return false;

  const reason = resolveRequestReason(formValues, formData);
  const exception = resolveWarrantyException(formValues, formData);

  const reasonMissing = !isFieldValueProvided(reason);
  const exceptionMissing =
    !isFieldValueProvided(exception) || exception === EMPTY_FIELD_PLACEHOLDER;

  return reasonMissing && exceptionMissing;
};

export const problemDescriptionConditionMatrix = [
  // Rule 1: Base Requirements
  {
    ruleName: "Base Requirements",
    description: "Fields always required regardless of other conditions",

    when: {},

    then: {
      require: ["requestReason"],

      hide: [
        "reasonForApprovalRequest",
        "approverName",
        "serialNumberForAssociatedPart",
        "repairedProductPartNumber",
        "repairedProductDescription",
        "caseReferenceNumber",
        "serviceBulletin",
        "warrantyException",
      ],
    },
  },

  // Rule 2.1: Part Failure
  {
    ruleName: "Part Failure",
    description:
      "When the request reason is part failure, show the subject, failure description, symptom, failure, date received, date repaired, date delivered and atlas case number fields",

    when: {
      requestReason: REQUEST_REASONS.PART_FAILURE,
    },

    then: {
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
      ],
    },
  },

  // Rule 2.2: Previous Repair
  {
    ruleName: "Previous Repair",
    description:
      "When the request reason is previous repair, show the subject, failure description, repair description, symptom, failure, date received, date repaired, date delivered, atlas case number, previous repair date, and files fields",

    when: {
      requestReason: REQUEST_REASONS.PREVIOUS_REPAIR,
    },

    then: {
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
        "files",
      ],
      show: ["caseReferenceNumber"],
    },
  },

  // Rule 2.3: Discretionary Reimbursement / Customer Satisfaction
  {
    ruleName: "Discretionary Reimbursement / Customer Satisfaction",
    description:
      "When the request reason is discretionary reimbursement or customer satisfaction, show the subject, failure description, reason for approval request and approver name fields",

    when: {
      requestReason: [
        REQUEST_REASONS.DISCRETIONARY_REIMBURSEMENT,
        REQUEST_REASONS.WARRANTY_EXCEPTION_DISCRETIONARY_REIMBURSEMENT,
        REQUEST_REASONS.WARRANTY_EXCEPTION_CUSTOMER_SATISFACTION,
      ],
    },

    then: {
      require: [
        "subject",
        "failureDescription",
        "reasonForApprovalRequest",
        "approverName",
        "dateRepaired",
      ],
      show: ["caseReferenceNumber"],
    },
  },

  // Rule 2.4: Shipping, Duties and Taxes
  {
    ruleName: "Shipping, Duties and Taxes",
    description:
      "When the request reason is shipping, duties and taxes, show the subject and files fields",

    when: {
      requestReason: REQUEST_REASONS.SHIPPING_DUTIES_TAXES,
    },
    then: {
      require: ["subject", "files", "caseReferenceNumber"],
      hide: [
        "reasonForApprovalRequest",
        "approverName",
        "dateReceived",
        "dateRepaired",
        "dateDelivered",
        "atlasCaseNumber",
        "datePreviousRepair",
        "repairDescription",
        "symptom",
        "failure",
        "failureDescription",
      ],
    },
  },

  // Rule 2.5: Surge or Preventive Maintenance
  {
    ruleName: "Surge or Preventive Maintenance",
    description:
      "When the request reason is surge, wear & tear, environmental or preventive maintenance, require the subject, failure description, symptom, failure, date received, date repaired, date delivered, atlas case number and repair description fields",

    when: {
      requestReason: REPAIR_REQUEST_REASONS,
    },

    then: {
      require: [
        "subject",
        "failureDescription",
        "symptom",
        "failure",
        "dateReceived",
        "dateRepaired",
        "dateDelivered",
        "atlasCaseNumber",
        "repairDescription",
      ],
    },
  },

  // Rule 2.6: Field Service
  {
    ruleName: "Field Service",
    description:
      "When the request reason is field service, require the subject, failure description, symptom, failure, and date repaired fields, and hide the atlas case number field",

    when: {
      requestReason: REQUEST_REASONS.FIELD_SERVICE,
    },

    then: {
      require: ["subject", "failureDescription", "symptom", "failure", "dateRepaired"],
      hide: ["atlasCaseNumber"],
      show: ["caseReferenceNumber"],
    },
  },

  // Rule 2.7: Accidental Damage
  {
    ruleName: "Accidental Damage",
    description:
      "When the request reason is accidental damage, require the subject, failure description, symptom, failure, date received, date repaired, date delivered, and repair description fields",

    when: {
      requestReason: REQUEST_REASONS.ACCIDENTAL_DAMAGE,
    },
    then: {
      require: [
        "subject",
        "failureDescription",
        "symptom",
        "failure",
        "dateReceived",
        "dateRepaired",
        "dateDelivered",
        "repairDescription",
      ],
      show: ["caseReferenceNumber"],
    },
  },

  // Rule 2.8: Accidental Damage + Not Serialized
  {
    ruleName: "Accidental Damage + Not Serialized",
    description:
      "When the request reason is accidental damage and the product is not serialized, require the serial number for associated part field",

    when: {
      requestReason: REQUEST_REASONS.ACCIDENTAL_DAMAGE,
      serialized: false,
    },
    then: {
      require: ["serialNumberForAssociatedPart"],
      show: ["caseReferenceNumber"],
    },
  },

  // Rule 2.9: New Defective Service Part
  {
    ruleName: "New Defective Service Part",
    description:
      "When the request reason is new defective service part, hide the date received, symptom and failure fields, and require the repaired product part number, repaired product description, subject, failure description, date repaired, date delivered, repair description and files fields",

    when: {
      requestReason: REQUEST_REASONS.NEW_DEFECTIVE_SERVICE_PART,
    },

    then: {
      hide: ["dateReceived", "symptom", "failure"],
      require: [
        "repairedProductPartNumber",
        "repairedProductDescription",
        "subject",
        "failureDescription",
        "dateRepaired",
        "dateDelivered",
        "repairDescription",
      ],
      show: ["files"],
    },
  },

  // Rule 2.10: Service Bulletin
  {
    ruleName: "Service Bulletin",
    description:
      "When the request reason is service bulletin, require the service bulletin, subject, failure description, symptom, failure, date received, date repaired and repair description fields",

    when: {
      requestReason: REQUEST_REASONS.SERVICE_BULLETIN,
    },

    then: {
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
    },
  },

  // Rule 3: Not Serialized
  {
    ruleName: "Not Serialized",
    description: "When the serial number is not serialized, make the attachment section optional",

    when: {
      serialized: false,
    },

    then: {
      show: ["files"],
    },
  },

  // Rule 4: Require approval reason when out-of-warranty or dateRepaired exceeds threshold.
  {
    ruleName: "Date Repaired older than 60 days",
    description:
      "When the date repaired exceeds the approval threshold or the warranty is inactive, make the reason for approval request field required. This rule overrides other rules.",

    when: {
      dateRepaired: (dateRepairedValue, formValues, formData) => {
        const productInfo = formData?.productInformation;
        if (!productInfo) return false;

        const serialized = productInfo.serialized || Boolean(productInfo.serialNumber?.trim());

        if (!serialized && !dateRepairedValue) return false;

        let isOutOfWarranty = false;
        if (serialized) {
          isOutOfWarranty = checkWarrantyStatus(productInfo);
        }

        let isDateRepairedOverThreshold = false;
        if (dateRepairedValue) {
          isDateRepairedOverThreshold = checkDateThreshold(dateRepairedValue, formData);
        }

        return isOutOfWarranty || isDateRepairedOverThreshold;
      },
    },

    then: {
      require: ["reasonForApprovalRequest"],
    },
  },

  // Rule 5: Hide Attachment Section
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

  // Rule 6: Warranty Exception
  {
    ruleName: "Warranty Exception on Case View",
    description: "Show warranty exception field only in case view when data exists",

    when: {
      isCaseData: (_, __, formData) => {
        return (
          formData?.isCaseData === true &&
          formData?.problemDescription?.warrantyException &&
          formData?.problemDescription?.warrantyException !== EMPTY_FIELD_PLACEHOLDER
        );
      },
    },

    then: {
      show: ["warrantyException"],
    },
  },
  // Rule 7: Hide dateReceived in ProblemDescription when expired warranty flow is active
  // (dateReceived is captured in ProductInformation section instead)
  {
    ruleName: "Expired Warranty - Hide Date Received",
    description:
      "When hasExpiredWarranty is true in productInformation, hide dateReceived in ProblemDescription because it is captured in ProductInformation",

    when: {
      hasExpiredWarranty: (_, __, formData) => {
        return formData?.productInformation?.hasExpiredWarranty === true;
      },
    },

    then: {
      hide: ["dateReceived"],
    },
  },

  ...warrantyExceptionOverrideRules,
  {
    ruleName:
      "Show populated fields when request reason and warranty exception are missing in case view",
    description:
      "When viewing case data with no request reason and no warranty exception, show base " +
      "problem fields and reveal any additional values returned by the API",
    when: { isCaseData: isCaseDataWithMissingReasonAndException },
    then: {
      optional: [
        "requestReason",
        "warrantyException",
        "subject",
        "failureDescription",
        "symptom",
        "failure",
        "repairDescription",
        "dateReceived",
        "dateRepaired",
        "dateDelivered",
      ],
      showIfProvided: [
        "atlasCaseNumber",
        "datePreviousRepair",
        "previousAtlasNumber",
        "caseReferenceNumber",
        "reasonForApprovalRequest",
        "approverName",
        "serviceBulletin",
        "serialNumberForAssociatedPart",
        "repairedProductPartNumber",
      ],
    },
  },
];
