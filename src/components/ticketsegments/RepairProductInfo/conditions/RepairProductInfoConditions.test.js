import { describe, it, expect } from "vitest";
import { repairProductInfoConditionMatrix } from "./RepairProductInfoConditions";

describe("RepairProductInfoConditions", () => {
  it("should export a non-empty condition matrix", () => {
    expect(Array.isArray(repairProductInfoConditionMatrix)).toBe(true);
    expect(repairProductInfoConditionMatrix.length).toBeGreaterThan(0);
  });

  it("should require partNumber", () => {
    const partRule = repairProductInfoConditionMatrix.find(
      (rule) => rule.then.require && rule.then.require.includes("partNumber")
    );
    expect(partRule).toBeDefined();
    expect(partRule.when).toEqual({});
  });
});
