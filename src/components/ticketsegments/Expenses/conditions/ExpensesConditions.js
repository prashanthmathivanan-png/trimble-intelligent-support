import {
  REQUEST_REASONS,
  NO_TECHNICIAN_REQUEST_REASONS,
} from "../../../../enums/requestReasons";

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
    description:
      "When the request reason is Shipping, Duties and Taxes, hide the labor table",

    when: {
      requestReason: REQUEST_REASONS.SHIPPING_DUTIES_TAXES,
    },

    then: {
      hide: ["laborTable"],
    },
  },
];
