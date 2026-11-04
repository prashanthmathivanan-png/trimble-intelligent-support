export const repairProductInfoConditionMatrix = [
  {
    ruleName: "Part Number always required",
    when: {},
    then: {
      require: ["partNumber"],
    },
  },
];
