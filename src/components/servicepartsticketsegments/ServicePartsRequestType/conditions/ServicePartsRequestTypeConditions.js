export const servicePartsRequestTypeConditionMatrix = [
  {
    ruleName: "Reason is required",
    description: "Reason is always required for Service Parts Support.",
    when: {},
    then: { require: ["reason"] },
  },
];
