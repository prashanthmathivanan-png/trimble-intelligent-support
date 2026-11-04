import { evaluateConditionMatrix } from "../../../../utils/ConditionMatrixUtils/conditionMatrixUtils";
import { rmaRequestorConditionMatrix } from "./RmaRequestorConditions";

describe("rmaRequestorConditionMatrix", () => {
  const evaluate = (formValues = {}, formData = {}) =>
    evaluateConditionMatrix(rmaRequestorConditionMatrix, formValues, formData);

  it("always requires distributionPartner, contact, contactInfo, and returnAddress", () => {
    const behaviors = evaluate();
    expect(behaviors.distributionPartner.required).toBe(true);
    expect(behaviors.contact.required).toBe(true);
    expect(behaviors.contactInfo.required).toBe(true);
    expect(behaviors.returnAddress.required).toBe(true);
  });

  it("does not require technician fields (excluded from RMA)", () => {
    const behaviors = evaluate();
    expect(behaviors.technicianName).toBeUndefined();
    expect(behaviors.technicianEmail).toBeUndefined();
  });

  it("hides return address for misshipment cases", () => {
    const behaviors = evaluate({}, { rmaCaseType: { resolvedCaseType: "RMA Misshipment" } });
    expect(behaviors.returnAddress.visible).toBe(false);
    expect(behaviors.returnAddress.required).toBe(false);
    expect(behaviors.distributionPartner.required).toBe(true);
    expect(behaviors.contact.required).toBe(true);
  });

  it("hides return address when rmaCaseType.resolvedCaseType is blank but rmaProductInformation is misshipment", () => {
    const behaviors = evaluate(
      {},
      {
        rmaCaseType: { resolvedCaseType: "" },
        rmaProductInformation: { resolvedCaseType: "RMA Misshipment" },
      }
    );
    expect(behaviors.returnAddress.visible).toBe(false);
  });

  it("hides return address for sales return cases", () => {
    const behaviors = evaluate({}, { rmaCaseType: { resolvedCaseType: "RMA Sales Return" } });
    expect(behaviors.returnAddress.visible).toBe(false);
    expect(behaviors.returnAddress.required).toBe(false);
  });
});
