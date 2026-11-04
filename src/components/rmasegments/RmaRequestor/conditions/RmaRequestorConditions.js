import { isRmaNonDefectiveCaseType } from "../../../../enums/caseTypes";
import { getEffectiveRmaCaseType } from "../../../../utils/RmaCaseTypeHelpers/rmaCaseTypeHelpers";

export const rmaRequestorConditionMatrix = [
  {
    ruleName: "Base Requirements",
    description: "Distribution partner and contact are always required for RMA",
    when: {},
    then: {
      require: ["distributionPartner", "contact", "contactInfo", "returnAddress"],
    },
  },
  {
    ruleName: "Non-defective hides return address",
    description: "Return address is not captured on misshipment or sales-return cases",
    when: {
      "rmaCaseType.resolvedCaseType": (_value, _formValues, formData) =>
        isRmaNonDefectiveCaseType(getEffectiveRmaCaseType(formData)),
    },
    then: {
      hide: ["returnAddress"],
    },
  },
];
