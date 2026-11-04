import { describe, it, expect } from "vitest";
import { CASE_TYPES } from "../../enums/caseTypes";
import { getResolvedRmaCaseType, getEffectiveRmaCaseType } from "./rmaCaseTypeHelpers";

describe("getResolvedRmaCaseType", () => {
  it("prefers rmaCaseType.resolvedCaseType", () => {
    expect(
      getResolvedRmaCaseType({
        rmaCaseType: { resolvedCaseType: CASE_TYPES.RMA_MISSHIPMENT },
        rmaProductInformation: { resolvedCaseType: CASE_TYPES.RMA_REPAIR },
      })
    ).toBe(CASE_TYPES.RMA_MISSHIPMENT);
  });

  it("falls back to rmaProductInformation.resolvedCaseType", () => {
    expect(
      getResolvedRmaCaseType({
        rmaProductInformation: { resolvedCaseType: CASE_TYPES.RMA_REPLACEMENT },
      })
    ).toBe(CASE_TYPES.RMA_REPLACEMENT);
  });

  it("does not fall back when rmaCaseType.resolvedCaseType is an empty string", () => {
    expect(
      getResolvedRmaCaseType({
        rmaCaseType: { resolvedCaseType: "" },
        rmaProductInformation: { resolvedCaseType: CASE_TYPES.RMA_REPLACEMENT },
      })
    ).toBe("");
  });
});

describe("getEffectiveRmaCaseType", () => {
  it("uses a non-empty rmaCaseType.resolvedCaseType", () => {
    expect(
      getEffectiveRmaCaseType({
        rmaCaseType: { resolvedCaseType: CASE_TYPES.RMA_MISSHIPMENT },
        rmaProductInformation: { resolvedCaseType: CASE_TYPES.RMA_REPAIR },
      })
    ).toBe(CASE_TYPES.RMA_MISSHIPMENT);
  });

  it("falls back to rmaProductInformation when rmaCaseType.resolvedCaseType is blank", () => {
    expect(
      getEffectiveRmaCaseType({
        rmaCaseType: { resolvedCaseType: "" },
        rmaProductInformation: { resolvedCaseType: CASE_TYPES.RMA_REPLACEMENT },
      })
    ).toBe(CASE_TYPES.RMA_REPLACEMENT);
    expect(
      getEffectiveRmaCaseType({
        rmaCaseType: { resolvedCaseType: "   " },
        rmaProductInformation: { resolvedCaseType: CASE_TYPES.RMA_MISSHIPMENT },
      })
    ).toBe(CASE_TYPES.RMA_MISSHIPMENT);
  });

  it("returns empty string when neither slice has a resolved type", () => {
    expect(getEffectiveRmaCaseType({})).toBe("");
  });
});
