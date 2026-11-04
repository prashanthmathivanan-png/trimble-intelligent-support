import {
  isRmaDefectivePartCaseType,
  isRmaNonDefectiveCaseType,
  isRmaUpgradeCaseType,
} from "../../../../enums/caseTypes";

export const rmaCaseTypeConditionMatrix = [
  {
    ruleName: "Base Requirements",
    description: "A case type from Product Details must be selected.",
    when: {},
    then: {
      require: ["selectedCaseType"],
      // Hide OOB until a subtype rule explicitly requires/shows it. Removing this
      // would leave OOB visible (and required via grid defaults) while selectedCaseType is empty.
      hide: ["outOfBoxFailure"],
    },
  },
  {
    ruleName: "Defective Part Out of Box",
    description: "Out of Box Failure is required for defective-part requests.",
    when: {
      selectedCaseType: (value) => isRmaDefectivePartCaseType(value),
    },
    then: {
      require: ["outOfBoxFailure"],
    },
  },
  {
    ruleName: "Non-defective hides Out of Box",
    description: "Misshipment and Sales Return have no DOA / out-of-box question.",
    when: {
      selectedCaseType: (value) => isRmaNonDefectiveCaseType(value),
    },
    then: {
      hide: ["outOfBoxFailure"],
    },
  },
  {
    ruleName: "Upgrade keeps Out of Box optional",
    description: "Upgrade keeps Out of Box visible without forcing a response.",
    when: {
      selectedCaseType: (value) => isRmaUpgradeCaseType(value),
    },
    then: {
      show: ["outOfBoxFailure"],
    },
  },
];
