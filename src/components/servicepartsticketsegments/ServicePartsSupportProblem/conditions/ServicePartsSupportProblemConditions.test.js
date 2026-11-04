import { describe, expect, it } from "vitest";
import { applyMatrixBehaviors } from "../../../../utils/FieldUtils/fieldUtils";
import { servicePartsSupportProblemGridFields } from "../data/ServicePartsSupportProblemFields";
import { servicePartsSupportProblemConditionMatrix } from "./ServicePartsSupportProblemConditions";

const getRequired = (fields, fieldId) => fields.find((field) => field.id === fieldId)?.required;

describe("servicePartsSupportProblemConditionMatrix", () => {
  it("does not require order reference fields for non-Order Status reasons", () => {
    const fields = applyMatrixBehaviors(
      servicePartsSupportProblemGridFields,
      {},
      { servicePartsRequestType: { reason: "Service Part Inquiry" } },
      servicePartsSupportProblemConditionMatrix
    );

    expect(getRequired(fields, "orderReferenceType")).toBe(false);
    expect(getRequired(fields, "orderReferenceNumber")).toBe(false);
  });

  it("requires order reference type and number only for Order Status reasons", () => {
    const currentLabelFields = applyMatrixBehaviors(
      servicePartsSupportProblemGridFields,
      {},
      { servicePartsRequestType: { reason: "Service Part Order Status" } },
      servicePartsSupportProblemConditionMatrix
    );
    const legacyLabelFields = applyMatrixBehaviors(
      servicePartsSupportProblemGridFields,
      {},
      { servicePartsRequestType: { reason: "Order Status" } },
      servicePartsSupportProblemConditionMatrix
    );

    expect(getRequired(currentLabelFields, "orderReferenceType")).toBe(true);
    expect(getRequired(currentLabelFields, "orderReferenceNumber")).toBe(true);
    expect(getRequired(legacyLabelFields, "orderReferenceType")).toBe(true);
    expect(getRequired(legacyLabelFields, "orderReferenceNumber")).toBe(true);
  });

  it("hides orderLines when empty and shows them when populated", () => {
    const emptyFields = applyMatrixBehaviors(
      servicePartsSupportProblemGridFields,
      { orderLines: [] },
      {},
      servicePartsSupportProblemConditionMatrix
    );
    const populatedFields = applyMatrixBehaviors(
      servicePartsSupportProblemGridFields,
      { orderLines: [{ id: "1", itemName: "Part A" }] },
      {},
      servicePartsSupportProblemConditionMatrix
    );

    expect(emptyFields.find((field) => field.id === "orderLines")?.showWhen).toBe(false);
    expect(populatedFields.find((field) => field.id === "orderLines")?.showWhen).toBe(true);
  });
});
