import { describe, it, expect } from "vitest";
import { buildCaseFilters } from "./caseOperations";

describe("caseOperations", () => {
  it("includes Dealer Warranty Claim and Service Support Case for requestTypes", () => {
    const filters = {
      requestType: {
        dealerWarrantyClaim: true,
        administrativeAssistance: true,
        repairAssistance: true,
        draft: false,
      },
      status: {},
      requested: {},
    };

    const result = buildCaseFilters(filters);

    expect(result.requestTypes).toEqual(["Dealer Warranty Claim", "Service Support Case"]);
  });

  it("returns only service support request type when only service support is selected", () => {
    const filters = {
      requestType: {
        dealerWarrantyClaim: false,
        administrativeAssistance: true,
        repairAssistance: false,
        draft: false,
      },
      status: {},
      requested: {},
    };

    const result = buildCaseFilters(filters);

    expect(result.requestTypes).toEqual(["Service Support Case"]);
  });

  it("maps rmaRepair and rmaReplacement to their API values", () => {
    expect(
      buildCaseFilters({
        requestType: { rmaRepair: true, draft: false },
        status: {},
        requested: {},
      }).requestTypes
    ).toEqual(["RMA Repair"]);

    expect(
      buildCaseFilters({
        requestType: { rmaReplacement: true, draft: false },
        status: {},
        requested: {},
      }).requestTypes
    ).toEqual(["RMA Replacement"]);
  });

  it("maps rmaSalesReturn to its API value", () => {
    expect(
      buildCaseFilters({
        requestType: { rmaSalesReturn: true, draft: false },
        status: {},
        requested: {},
      }).requestTypes
    ).toEqual(["RMA Sales Return"]);
  });
});
