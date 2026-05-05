export const productInformationConditionMatrix = [
  // Rule 1: Base Requirements
  {
    ruleName: "Base Requirements",
    description: "Part Number always required",

    when: {},

    then: {
      require: ["partNumber"],

      hide: ["salesOrderNumber"],
    },
  },

  // Rule 2: Not Serialized
  {
    ruleName: "Not Serialized",
    description:
      "When the serial number is not serialized, show the sales order number field",

    when: {
      serialized: false,
    },

    then: {
      hide: ["salesOrder"],

      require: ["salesOrderNumber"],
    },
  },
];
