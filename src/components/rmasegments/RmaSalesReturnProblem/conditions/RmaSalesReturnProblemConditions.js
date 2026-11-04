export const rmaSalesReturnProblemConditionMatrix = [
  {
    ruleName: "Sales Return base",
    description: "Subject, Description, and Quantity are always required",
    when: {},
    then: {
      require: ["subject", "description", "quantity"],
      optional: ["caseReferenceNumber", "files"],
    },
  },
  {
    ruleName: "Serialized quantity is fixed",
    description: "Serialized sales-return cases quantity is hidden",
    when: {
      "rmaProductInformation.isSerialized": true,
    },
    then: {
      hide: ["quantity"],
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
