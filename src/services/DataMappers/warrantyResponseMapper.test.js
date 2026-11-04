import { describe, it, expect } from "vitest";
import { POLICY_TYPES } from "../../enums/constants";
import {
  mapWarrantyResponseToFormUpdate,
  WARRANTY_RESPONSE_MESSAGES,
} from "./warrantyResponseMapper";

describe("warrantyResponseMapper", () => {
  it("maps active warranty response into form update", () => {
    const warrantyData = {
      warranties: [
        {
          contractType: "Protected Plus",
          planType: "Gold",
          policyType: "Under Warranty",
          registrationStatus: "Registered",
          warrantyStartDate: "2025-01-01",
          warrantyEndDate: "2026-01-01",
        },
      ],
      requestReasons: ["Claim"],
    };

    const currentValues = {
      contractType: "-",
      planType: "-",
      policyType: "-",
      registrationStatus: "-",
      warrantyStartDate: "-",
      warrantyEndDate: "-",
    };

    const result = mapWarrantyResponseToFormUpdate(warrantyData, currentValues, "2026-07-24");

    expect(result).toEqual({
      contractType: "Protected Plus",
      planType: "Gold",
      policyType: "Under Warranty",
      registrationStatus: "Registered",
      warrantyStartDate: "2025-01-01",
      warrantyEndDate: "2026-01-01",
      requestReasons: ["Claim"],
      lastConfirmedDateReceived: "2026-07-24",
      dateReceivedApiCompleted: true,
      warrantyEvaluated: true,
      dateReceivedValidationStatus: "success",
      dateReceivedValidationMessage: WARRANTY_RESPONSE_MESSAGES.success,
    });
  });

  it("falls back to current values when active warranty fields are missing", () => {
    const warrantyData = {
      warranties: [{}],
      requestReasons: [],
    };

    const currentValues = {
      contractType: "Fallback Contract",
      planType: "Fallback Plan",
      policyType: "Fallback Policy",
      registrationStatus: "Fallback Registration",
      warrantyStartDate: "2025-02-01",
      warrantyEndDate: "2026-02-01",
    };

    const result = mapWarrantyResponseToFormUpdate(warrantyData, currentValues, "2026-07-24");

    expect(result.contractType).toBe("Fallback Contract");
    expect(result.planType).toBe("Fallback Plan");
    expect(result.policyType).toBe("Fallback Policy");
    expect(result.registrationStatus).toBe("Fallback Registration");
    expect(result.warrantyStartDate).toBe("2025-02-01");
    expect(result.warrantyEndDate).toBe("2026-02-01");
    expect(result.dateReceivedValidationStatus).toBe("success");
  });

  it("maps empty warranties to out-of-warranty update", () => {
    const result = mapWarrantyResponseToFormUpdate(
      { warranties: [], requestReasons: ["Out of Warranty"] },
      { contractType: "Should be replaced" },
      "2026-07-24"
    );

    expect(result).toEqual({
      policyType: POLICY_TYPES.OUT_OF_WARRANTY,
      contractType: "-",
      planType: "-",
      registrationStatus: "-",
      warrantyStartDate: "-",
      warrantyEndDate: "-",
      requestReasons: ["Out of Warranty"],
      lastConfirmedDateReceived: "2026-07-24",
      dateReceivedApiCompleted: true,
      warrantyEvaluated: true,
      dateReceivedValidationStatus: "error",
      dateReceivedValidationMessage: WARRANTY_RESPONSE_MESSAGES.outOfWarranty,
    });
  });

  it("handles invalid input defensively", () => {
    const result = mapWarrantyResponseToFormUpdate(undefined, undefined, "");

    expect(result.policyType).toBe(POLICY_TYPES.OUT_OF_WARRANTY);
    expect(result.requestReasons).toEqual([]);
    expect(result.dateReceivedApiCompleted).toBe(true);
    expect(result.warrantyEvaluated).toBe(true);
  });
});
