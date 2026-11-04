import { getRmaProblemComponent, getRmaProblemSectionKey } from "./sectionComponents";
import RmaProblemDescription from "../components/rmasegments/RmaProblemDescription/RmaProblemDescription";
import RmaMisshipmentProblem from "../components/rmasegments/RmaMisshipmentProblem/RmaMisshipmentProblem";
import UpgradeProblemDescription from "../components/rmasegments/UpgradeProblemDescription/UpgradeProblemDescription";
import RmaSalesReturnProblem from "../components/rmasegments/RmaSalesReturnProblem/RmaSalesReturnProblem";
import { CASE_TYPES } from "./caseTypes";

describe("getRmaProblemComponent", () => {
  it("returns the misshipment Problem component for canonical and alias types", () => {
    expect(
      getRmaProblemComponent({
        rmaCaseType: { resolvedCaseType: CASE_TYPES.RMA_MISSHIPMENT },
      })
    ).toBe(RmaMisshipmentProblem);
    expect(
      getRmaProblemComponent({
        rmaCaseType: { resolvedCaseType: "RMA Mis-Shipment" },
      })
    ).toBe(RmaMisshipmentProblem);
  });

  it("returns the Upgrade Problem component for upgrade types", () => {
    expect(
      getRmaProblemComponent({
        rmaCaseType: { resolvedCaseType: CASE_TYPES.RMA_UPGRADE },
      })
    ).toBe(UpgradeProblemDescription);
    expect(
      getRmaProblemComponent({
        rmaProductInformation: { resolvedCaseType: CASE_TYPES.RMA_UPGRADE },
      })
    ).toBe(UpgradeProblemDescription);
  });

  it("returns the Repair/Replace Problem component for defective-part types", () => {
    expect(
      getRmaProblemComponent({
        rmaCaseType: { resolvedCaseType: CASE_TYPES.RMA_REPAIR },
      })
    ).toBe(RmaProblemDescription);
    expect(
      getRmaProblemComponent({
        rmaCaseType: { resolvedCaseType: CASE_TYPES.RMA_REPLACEMENT },
      })
    ).toBe(RmaProblemDescription);
  });

  it("falls back to Repair Problem when no resolved type is set", () => {
    expect(getRmaProblemComponent({})).toBe(RmaProblemDescription);
  });

  it("uses rmaProductInformation when rmaCaseType.resolvedCaseType is blank during hydration", () => {
    expect(
      getRmaProblemComponent({
        rmaCaseType: { resolvedCaseType: "" },
        rmaProductInformation: { resolvedCaseType: CASE_TYPES.RMA_MISSHIPMENT },
      })
    ).toBe(RmaMisshipmentProblem);
  });

  it("returns the Sales Return Problem component", () => {
    expect(
      getRmaProblemComponent({
        rmaCaseType: { resolvedCaseType: CASE_TYPES.RMA_SALES_RETURN },
      })
    ).toBe(RmaSalesReturnProblem);
  });
});

describe("getRmaProblemSectionKey", () => {
  it("remounts misshipment and upgrade independently of Repair/Replace", () => {
    expect(
      getRmaProblemSectionKey({
        rmaCaseType: { resolvedCaseType: CASE_TYPES.RMA_MISSHIPMENT },
      })
    ).toBe("rmaMisshipmentProblem");
    expect(
      getRmaProblemSectionKey({
        rmaCaseType: { resolvedCaseType: CASE_TYPES.RMA_UPGRADE },
      })
    ).toBe("rmaUpgradeProblemDescription");
    expect(
      getRmaProblemSectionKey({
        rmaCaseType: { resolvedCaseType: CASE_TYPES.RMA_REPAIR },
      })
    ).toBe("rmaProblemDescription");
    expect(
      getRmaProblemSectionKey({
        rmaCaseType: { resolvedCaseType: CASE_TYPES.RMA_REPLACEMENT },
      })
    ).toBe("rmaProblemDescription");
    expect(
      getRmaProblemSectionKey({
        rmaCaseType: { resolvedCaseType: CASE_TYPES.RMA_SALES_RETURN },
      })
    ).toBe("rmaSalesReturnProblem");
  });
});
