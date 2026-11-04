import { REQUEST_REASONS, NO_TECHNICIAN_REQUEST_REASONS } from "../../../../enums/requestReasons";

export const expensesConditionMatrix = [
  // Rule 1: Base Requirements
  {
    ruleName: "Base Requirements",
    description: "Parts table always required, other tables optional",

    when: {},

    then: {
      require: ["partsTable"],
    },
  },

  // Rule 2: Request Reason is Field Service or Shipping, Duties and Taxes
  {
    ruleName: "Request Reason is Field Service or Shipping, Duties and Taxes",
    description:
      "When the request reason is Field Service or Shipping, Duties and Taxes, secretly require the parts table",

    when: {
      requestReason: NO_TECHNICIAN_REQUEST_REASONS,
    },

    then: {
      secretlyRequired: ["partsTable"],
    },
  },

  // Rule 3: Request Reason is Shipping, Duties and Taxes
  {
    ruleName: "Request Reason is Shipping, Duties and Taxes",
    description: "When the request reason is Shipping, Duties and Taxes, hide the labor table",

    when: {
      requestReason: REQUEST_REASONS.SHIPPING_DUTIES_TAXES,
    },

    then: {
      hide: ["laborTable"],
    },
  },

  // Rule 4: Field Service Job selected
  {
    ruleName: "Field Service Job selected",
    description:
      "When the field service job radio is set to yes, keep the parts table required for validation but hide and clear it so parts are not submitted for Field Service claims",

    when: {
      isFieldServiceJob: (isFieldServiceJob, formValues, formData) => {
        const isFieldServiceJobSelected = isFieldServiceJob === "yes";
        const isCaseDataFieldServiceForDiscretionaryReimbursement =
          formValues?.requestReason === REQUEST_REASONS.DISCRETIONARY_REIMBURSEMENT &&
          formData?.isCaseData === true &&
          isFieldServiceJobSelected;
        return !(formData?.isCaseData === true)
          ? isFieldServiceJobSelected
          : isCaseDataFieldServiceForDiscretionaryReimbursement;
      },
    },

    then: {
      secretlyRequired: ["partsTable"],
      clearOnHide: ["partsTable"],
    },
  },

  // Rule 5: Show Field Service Job radio for eligible Discretionary Reimbursement claims
  {
    ruleName: "Show Field Service Job radio",
    description:
      "Show the Is this a Field Service Job radio only for Discretionary Reimbursement when field service labour hours are configured on the product",

    when: {
      requestReason: (requestReason, formValues, formData) => {
        const fieldServiceLabourHours = formData?.productInformation?.fieldServiceLabourHours || 0;
        const isEligibleDiscretionaryClaim =
          requestReason === REQUEST_REASONS.DISCRETIONARY_REIMBURSEMENT &&
          fieldServiceLabourHours > 0;
        const isCaseDataFieldServiceForDiscretionaryReimbursement =
          requestReason === REQUEST_REASONS.DISCRETIONARY_REIMBURSEMENT &&
          formData?.isCaseData === true &&
          formValues?.isFieldServiceJob === "yes";

        return formData?.isCaseData === true
          ? isCaseDataFieldServiceForDiscretionaryReimbursement
          : isEligibleDiscretionaryClaim;
      },
    },

    then: {
      show: ["isFieldServiceJob"],
    },
  },
];
