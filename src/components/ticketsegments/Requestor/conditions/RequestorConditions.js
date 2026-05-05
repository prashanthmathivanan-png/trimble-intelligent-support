import {
  REQUEST_REASONS,
  NO_TECHNICIAN_REQUEST_REASONS,
} from "../../../../enums/requestReasons";

export const requestorConditionMatrix = [
  // Rule 1: Base Requirements
  {
    ruleName: "Base Requirements",
    description: "Core requestor fields always required",

    when: {},

    then: {
      require: [
        "distributionPartner",
        "contact",
        "contactInfo",
        "technicianName",
        "technicianEmail",
      ],
    },
  },

  // Rule 2: Request Reason is Discretionary Reimbursement/Customer satisfaction or New Defective Service Part
  {
    ruleName:
      "Request Reason is Discretionary Reimbursement/Customer satisfaction or New Defective Service Part or Service Bulletin",
    description:
      "When the request reason is Discretionary Reimbursement/Customer satisfaction or New Defective Service Part or Service Bulletin, the technician name and email fields are optional",

    when: {
      requestReason: [
        REQUEST_REASONS.DISCRETIONARY_REIMBURSEMENT,
        REQUEST_REASONS.NEW_DEFECTIVE_SERVICE_PART,
        REQUEST_REASONS.SERVICE_BULLETIN,
      ],
    },

    then: {
      optional: ["technicianName", "technicianEmail"],
    },
  },

  // Rule 3: Request Reason is Field Service or Shipping, Duties and Taxes
  {
    ruleName: "Request Reason is Field Service or Shipping, Duties and Taxes",
    description:
      "When the request reason is Field Service or Shipping, Duties and Taxes, hide the technician name and email fields",

    when: {
      requestReason: NO_TECHNICIAN_REQUEST_REASONS,
    },

    then: {
      hide: ["technicianName", "technicianEmail"],
    },
  },
];
