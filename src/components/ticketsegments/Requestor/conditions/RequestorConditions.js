import { REQUEST_REASONS, NO_TECHNICIAN_REQUEST_REASONS } from "../../../../enums/requestReasons";
import { contactLookupConditions } from "../../shared/contactLookup/contactLookupConditions";

export const requestorConditionMatrix = [
  // Shared DP + Contact required rules
  ...contactLookupConditions,

  // Rule 1: Requestor-specific base requirements (technician fields)
  {
    ruleName: "Requestor Base Requirements",
    description: "Core requestor fields always required (technician + contact info)",

    when: {},

    then: {
      require: ["contactInfo", "technicianName", "technicianEmail"],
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
        REQUEST_REASONS.WARRANTY_EXCEPTION_DISCRETIONARY_REIMBURSEMENT,
        REQUEST_REASONS.WARRANTY_EXCEPTION_CUSTOMER_SATISFACTION,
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
  // Rule 4: Warranty Exception is Service Bulletin (overrides request reason rules)
  {
    ruleName: "Warranty Exception is Service Bulletin",
    description:
      "When case view has warrantyException of Service Bulletin, apply Service Bulletin field rules regardless of request reason",

    when: {
      isCaseData: (_, __, formData) => {
        return (
          formData?.isCaseData === true &&
          formData?.problemDescription?.warrantyException === REQUEST_REASONS.SERVICE_BULLETIN
        );
      },
    },

    then: {
      show: ["technicianName", "technicianEmail"],
      optional: ["technicianName", "technicianEmail"],
    },
  },
];
