import { evaluateConditionMatrix } from "../../../../utils/ConditionMatrixUtils/conditionMatrixUtils";
import { rmaSalesReturnProblemConditionMatrix } from "./RmaSalesReturnProblemConditions";

const evaluate = (formValues, formData = {}) =>
  evaluateConditionMatrix(rmaSalesReturnProblemConditionMatrix, formValues, formData, {
    accumulate: true,
  });

describe("rmaSalesReturnProblemConditionMatrix", () => {
  it("requires subject, description, and quantity by default", () => {
    const behaviors = evaluate({});

    expect(behaviors.subject).toEqual(expect.objectContaining({ visible: true, required: true }));
    expect(behaviors.description).toEqual(
      expect.objectContaining({ visible: true, required: true })
    );
    expect(behaviors.reasonForApprovalRequest).toBeUndefined();
    expect(behaviors.approverName).toBeUndefined();
    expect(behaviors.quantity).toEqual(expect.objectContaining({ visible: true, required: true }));
    expect(behaviors.files).toEqual(expect.objectContaining({ visible: true, required: false }));
  });

  it("hides quantity on the serialized flow", () => {
    const behaviors = evaluate({}, { rmaProductInformation: { isSerialized: true } });

    expect(behaviors.quantity).toEqual(expect.objectContaining({ visible: false }));
  });

  it("does not include request reason, problem type, or delivery number", () => {
    const behaviors = evaluate({});

    expect(behaviors.requestReason).toBeUndefined();
    expect(behaviors.problemType).toBeUndefined();
    expect(behaviors.deliveryShipNumber).toBeUndefined();
  });

  it("hides attachments in case view", () => {
    const behaviors = evaluate({ hideAttachmentSection: true });

    expect(behaviors.files.visible).toBe(false);
  });
});
