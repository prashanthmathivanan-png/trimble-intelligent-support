import { evaluateConditionMatrix } from "../../../../utils/ConditionMatrixUtils/conditionMatrixUtils";
import { upgradeProblemDescriptionConditionMatrix } from "./UpgradeProblemDescriptionConditions";

describe("upgradeProblemDescriptionConditionMatrix", () => {
  it("requires subject and description and shows optional problem fields", () => {
    const behaviors = evaluateConditionMatrix(upgradeProblemDescriptionConditionMatrix, {}, {});

    expect(behaviors.subject).toEqual({ visible: true, required: true });
    expect(behaviors.failureDescription).toEqual({ visible: true, required: true });
    expect(behaviors.symptom.visible).toBe(true);
    expect(behaviors.failure.visible).toBe(true);
    expect(behaviors.caseReferenceNumber.visible).toBe(true);
    expect(behaviors.files.visible).toBe(true);
    expect(behaviors.files.required).toBe(false);
  });

  it("hides files when hideAttachmentSection is true", () => {
    const behaviors = evaluateConditionMatrix(
      upgradeProblemDescriptionConditionMatrix,
      { hideAttachmentSection: true },
      {}
    );

    expect(behaviors.files.visible).toBe(false);
    expect(behaviors.files.required).toBe(false);
  });
});
