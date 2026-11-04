export const rmaProductInformationConditionMatrix = [
  // Rule 1: Base Requirements
  {
    ruleName: "Base Requirements",
    description: "Part Number always required",

    when: {},

    then: {
      require: ["partNumber"],

      hide: ["salesOrderNumber", "dateReceived"],
    },
  },

  // Rule 2: Not Serialized
  {
    ruleName: "Not Serialized",
    description: "When the serial number is not serialized, show the sales order number field",

    when: {
      serialized: false,
    },

    then: {
      hide: ["salesOrder"],

      require: ["salesOrderNumber"],
    },
  },

  // Rule 3: Expired Warranty (Grace Period)
  {
    ruleName: "Expired Warranty Grace Period",
    description: "When hasExpiredWarranty is true, show the dateReceived field",

    when: {
      hasExpiredWarranty: true,
    },

    then: {
      show: ["dateReceived"],
      require: ["dateReceived"],
    },
  },
];
