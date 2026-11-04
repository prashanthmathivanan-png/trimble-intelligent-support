import { describe, it, expect } from "vitest";
import { repairProblemConditionMatrix } from "./RepairProblemConditions";

describe("RepairProblemConditions", () => {
  it("should export a non-empty condition matrix", () => {
    expect(Array.isArray(repairProblemConditionMatrix)).toBe(true);
    expect(repairProblemConditionMatrix.length).toBeGreaterThan(0);
  });

  it("should require subject", () => {
    const subjectRule = repairProblemConditionMatrix.find(
      (rule) => rule.then.require && rule.then.require.includes("subject")
    );
    expect(subjectRule).toBeDefined();
    expect(subjectRule.when).toEqual({});
  });

  it("should require description", () => {
    const descRule = repairProblemConditionMatrix.find(
      (rule) => rule.then.require && rule.then.require.includes("description")
    );
    expect(descRule).toBeDefined();
    expect(descRule.when).toEqual({});
  });

  it("should not require symptom or failure", () => {
    const allRequired = repairProblemConditionMatrix.flatMap((rule) => rule.then.require || []);
    expect(allRequired).not.toContain("symptom");
    expect(allRequired).not.toContain("failure");
  });
});
