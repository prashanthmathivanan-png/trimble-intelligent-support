import { SERVICE_PARTS_ORDER_STATUS_REASONS } from "../../../../enums/servicePartsReasons";

export const servicePartsSupportProblemConditionMatrix = [
  {
    ruleName: "Service Parts Support Problem base",
    description:
      "Order reference optional by default; subject and description required; order lines shown only when populated.",
    when: {},
    then: {
      optional: ["orderReferenceType", "orderReferenceNumber"],
      require: ["subject", "description"],
      showIfProvided: ["orderLines"],
    },
  },
  {
    ruleName: "Order reference required for Order Status",
    description: "Order reference type and number are required when the reason is Order Status.",
    when: {
      "servicePartsRequestType.reason": SERVICE_PARTS_ORDER_STATUS_REASONS,
    },
    then: { require: ["orderReferenceType", "orderReferenceNumber"] },
  },
];
