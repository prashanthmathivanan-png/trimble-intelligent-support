import { describe, it, expect } from "vitest";
import { CASE_TYPES } from "../../../enums/caseTypes";
import { getUiFieldsForSection, resolveUiFieldValue } from "./uiSectionFields";

describe("uiSectionFields", () => {
  it("exposes warranty product information UI fields", () => {
    const fields = getUiFieldsForSection("productInformation");
    expect(fields.idSet.has("serialNumber")).toBe(true);
    expect(fields.idSet.has("productName")).toBe(true);
    expect(fields.idSet.has("serialNumberStatus")).toBe(true);
    expect(fields.idSet.has("resolvedCaseType")).toBe(false);
  });

  it("picks the RMA problem field set from case type", () => {
    const repair = getUiFieldsForSection("rmaProblem", CASE_TYPES.RMA_REPAIR);
    const misshipment = getUiFieldsForSection("rmaProblem", CASE_TYPES.RMA_MISSHIPMENT);

    expect(repair.idSet.has("failureDescription")).toBe(true);
    expect(repair.idSet.has("problemType")).toBe(false);
    expect(misshipment.idSet.has("problemType")).toBe(true);
    expect(misshipment.idSet.has("deliveryShipNumber")).toBe(true);
  });

  it("resolves mapper aliases for UI field ids", () => {
    expect(
      resolveUiFieldValue(
        { serviceBulletinTable: [{ serviceBulletinNumber: "SB-1" }] },
        "serviceBulletin"
      )
    ).toEqual({
      key: "serviceBulletinTable",
      value: [{ serviceBulletinNumber: "SB-1" }],
    });
  });
});
